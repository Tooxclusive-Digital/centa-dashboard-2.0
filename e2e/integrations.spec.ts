import { expect, settle, test } from "./support/app";

/*
 * Settings > Integrations and each person's connections. The API is
 * answered here: the recording predates these pages.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

const catalog = {
  settings: {
    calendar: {
      enabled: true,
      providers: { google_calendar: true, microsoft_calendar: true },
      features: { oneOnOnes: true, interviews: true, leave: true },
    },
    slack: {
      channelId: null,
      channelName: null,
      announcements: true,
      whosOutDaily: true,
      directMessages: true,
    },
    calendar_feeds: { enabled: false, kinds: { whos_out: true, holidays: true, my_shifts: true } },
    google_workspace: { domain: null, verifiedAt: null, outOfOffice: false },
  },
  available: {
    google_calendar: true,
    microsoft_calendar: false,
    slack: true,
    google_workspace: false,
    calendar_feeds: true,
  },
  people: {
    google_calendar: { connected: 3, needsAttention: 1 },
    microsoft_calendar: { connected: 0, needsAttention: 0 },
  },
  slack: null,
  workspace: null,
  canManage: true,
  comingSoon: ["google_workspace"],
};

const mine = (connected: boolean) => ({
  calendars: [
    {
      provider: "google_calendar",
      name: "Google Calendar",
      available: true,
      connection: connected
        ? {
            id: "c1",
            provider: "google_calendar",
            accountLabel: "ifeoma@example.com",
            status: "active",
            lastError: null,
            lastErrorAt: null,
            lastSyncedAt: null,
            connectedAt: new Date().toISOString(),
          }
        : null,
    },
    { provider: "microsoft_calendar", name: "Outlook Calendar", available: false, connection: null },
  ],
  features: { oneOnOnes: true, interviews: true, leave: true },
  feeds: [],
  slack: { connected: false, directMessagesOn: true, mine: true },
});

// The demo session predates the integrations keys: the API's canManage decides.
test("the integrations page shows each one, and a switch saves", async ({ page }) => {
  await page.route("**/backend/api/integrations", (route) =>
    route.fulfill({ json: { status: "success", data: catalog } }),
  );
  await page.route("**/backend/api/integrations/me", (route) =>
    route.fulfill({ json: { status: "success", data: mine(false) } }),
  );
  const saved = page.waitForRequest(
    (request) =>
      request.method() === "PATCH" && request.url().endsWith("/api/integrations/settings/calendar"),
  );
  await page.route("**/backend/api/integrations/settings/calendar", (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: { ...catalog.settings.calendar, features: { ...catalog.settings.calendar.features, interviews: false } },
      },
    }),
  );

  await page.goto("/dashboard/settings/integrations");
  await expect(page.getByRole("heading", { level: 1, name: "Integrations" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Google Calendar/ })).toContainText("Needs attention");
  await expect(page.getByRole("button", { name: /Google Calendar/ })).toContainText("3 people connected");
  await expect(page.getByRole("button", { name: /Outlook Calendar/ })).toBeDisabled();
  await expect(page.getByRole("button", { name: /Slack/ })).toContainText("Set up");
  // Held back (as Google is while its review is pending): shown, not openable.
  await expect(page.getByRole("button", { name: /Google Workspace/ })).toContainText("Coming soon");
  await expect(page.getByRole("button", { name: /Google Workspace/ })).toBeDisabled();

  await page.getByRole("button", { name: /Google Calendar/ }).click();
  await settle(page);
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("One person needs to reconnect.")).toBeVisible();
  await sheet.getByRole("switch", { name: "Interviews" }).click();
  expect((await saved).postDataJSON()).toEqual({ features: { interviews: false } });
  await expect(sheet.getByRole("switch", { name: "Interviews" })).not.toBeChecked();
});

test("connecting a calendar opens a tab, and the profile hears back", async ({ page }) => {
  let connected = false;
  await page.route("**/backend/api/auth/profile", (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: { first_name: "Ifeoma", last_name: "Nnaji", email: "ifeoma@example.com", avatar: "" },
      },
    }),
  );
  await page.route("**/backend/api/integrations/me", (route) =>
    route.fulfill({ json: { status: "success", data: mine(connected) } }),
  );
  const asked = page.waitForRequest((request) =>
    request.url().includes("/api/integrations/calendar/google_calendar/connect"),
  );
  // Stands in for the provider's sign-in and the API's callback, which end
  // on the done page when the sign-in tab can't message this tab directly.
  await page.route("**/backend/api/integrations/calendar/google_calendar/connect**", (route) => {
    connected = true;
    return route.fulfill({
      json: {
        status: "success",
        data: { url: "/integrations/done?integration=google_calendar&result=connected" },
      },
    });
  });

  await page.goto("/dashboard/settings/profile");
  const card = page.getByRole("region", { name: "Connected calendars" });
  await expect(card.getByText("Not connected")).toBeVisible();
  const opened = page.waitForEvent("popup");
  await card.getByRole("button", { name: "Connect" }).click();
  const popup = await opened;

  const returnTo = new URL((await asked).url()).searchParams.get("returnTo");
  expect(returnTo).toMatch(/\/integrations\/done$/);
  await expect(page.getByText("Google Calendar is connected", { exact: true })).toBeVisible();
  await expect(card.getByText("ifeoma@example.com")).toBeVisible();
  // It opened the window, so it may close it (often before we look).
  await expect.poll(() => popup.isClosed()).toBe(true);
  await expect(page).toHaveURL(/\/dashboard\/settings\/profile$/);
});

test("booking a 1-on-1 warns when someone is busy then", async ({ page }) => {
  await page.route("**/backend/api/approvals/summary", (route) =>
    route.fulfill({ json: { status: "success", data: { count: 0, escalated: 0, hasTeam: true, relevant: true } } }),
  );
  await page.route("**/backend/api/integrations/me", (route) =>
    route.fulfill({ json: { status: "success", data: mine(true) } }),
  );
  await page.route("**/backend/api/integrations/calendar/availability", (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: [
          {
            userId: "u-report",
            employeeId: "e-report",
            name: "Sani Yusuf",
            status: "busy",
            busy: [{ start: new Date().toISOString(), end: new Date().toISOString() }],
          },
        ],
      },
    }),
  );

  await page.goto("/dashboard/performance/one-on-ones");
  await page.getByRole("button", { name: "Schedule" }).click();
  await settle(page);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/Goes on your Google Calendar \(ifeoma@example\.com\) with a Meet link/)).toBeVisible();
  await dialog.getByRole("combobox").first().click();
  await page.getByRole("option").first().click();
  await expect(dialog.getByRole("status")).toHaveText("Sani Yusuf is busy then, by their calendar.");
});
