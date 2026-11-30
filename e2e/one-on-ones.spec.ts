import { expect, settle, test } from "./support/app";

/*
 * 1-on-1s. Opening Schedule crashed the page ("Invalid time value"):
 * the date field read "2026-11-28T09:00" as a plain date. The time box
 * wasn't wired up either, so the chosen time was lost.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

test("scheduling a 1-on-1 sends the day and time chosen", async ({ page }) => {
  // A manager: someone reports to them, so they can schedule.
  await page.route("**/backend/api/approvals/summary", (route) =>
    route.fulfill({ json: { status: "success", data: { count: 0, escalated: 0, hasTeam: true, relevant: true } } }),
  );
  const sent = page.waitForRequest(
    (request) => request.method() === "POST" && /\/backend\/api\/one-on-ones$/.test(request.url()),
  );
  await page.route("**/backend/api/one-on-ones", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ json: { status: "success", data: { id: "00000000-0000-4000-8000-000000000001" } } })
      : route.fallback(),
  );

  await page.goto("/dashboard/performance/one-on-ones");
  await page.getByRole("button", { name: "Schedule" }).click();
  await settle(page);

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: /pick a date/i })).toHaveCount(0);
  await expect(dialog.getByLabel("Time")).toHaveValue("09:00");

  // The first is the person; the second is the length.
  await dialog.getByRole("combobox").first().click();
  await page.getByRole("option").first().click();
  await dialog.getByLabel("Time").fill("14:30");
  await dialog.getByRole("button", { name: "Schedule" }).click();

  const body = (await sent).postDataJSON() as { scheduledFor: string };
  const when = new Date(body.scheduledFor);
  expect([when.getHours(), when.getMinutes()]).toEqual([14, 30]);
});

test("someone overseeing a 1-on-1 can read it but not change it", async ({ page }) => {
  const id = "00000000-0000-4000-8000-000000000002";
  const person = (name: string, n: number) => ({ id: `00000000-0000-4000-8000-00000000001${n}`, name, avatarUrl: null });
  const manager = person("Chidi Nwosu", 1);
  const report = person("Sani Yusuf", 2);
  await page.route("**/backend/api/one-on-ones", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({
          json: {
            status: "success",
            data: [{ id, scheduledFor: new Date().toISOString(), status: "scheduled", myRole: "viewer", withPerson: manager, manager, report }],
          },
        })
      : route.fallback(),
  );
  await page.route(`**/backend/api/one-on-ones/${id}`, (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: {
          id,
          scheduledFor: new Date().toISOString(),
          status: "scheduled",
          sharedNotes: "Agreed the new targets.",
          myRole: "viewer",
          canEdit: false,
          manager,
          report,
          agenda: [{ id: "a1", body: "Targets", isDone: false, goalId: null, goalTitle: null, mine: false }],
          privateNote: "",
          tasks: [],
        },
      },
    }),
  );

  await page.goto("/dashboard/performance/one-on-ones");
  await page.getByRole("button", { name: /Across my team/ }).click();
  await page.getByRole("link", { name: "Chidi Nwosu with Sani Yusuf" }).first().click();

  await expect(page.getByRole("heading", { level: 1, name: "1-on-1: Chidi Nwosu and Sani Yusuf" })).toBeVisible();
  await expect(page.getByText("Agreed the new targets.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "New agenda item" })).toHaveCount(0);
  await expect(page.getByText("Private notes", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Mark as done" })).toHaveCount(0);
});

test("the manager can move a 1-on-1 to a new time", async ({ page }) => {
  const id = "00000000-0000-4000-8000-000000000003";
  const at = new Date(Date.now() + 2 * 86_400_000);
  at.setHours(10, 0, 0, 0);
  const person = (name: string, n: number) => ({ id: `00000000-0000-4000-8000-00000000002${n}`, name, avatarUrl: null });
  const meeting = {
    id,
    scheduledFor: at.toISOString(),
    status: "scheduled",
    sharedNotes: "",
    myRole: "manager",
    canEdit: true,
    manager: person("Ngozi Eze", 1),
    report: person("Amara Okafor", 2),
    agenda: [],
    privateNote: "",
    tasks: [],
  };
  const sent = page.waitForRequest((request) => request.method() === "PATCH" && request.url().endsWith(`/one-on-ones/${id}`));
  await page.route(`**/backend/api/one-on-ones/${id}`, (route) =>
    route.fulfill({ json: { status: "success", data: meeting } }),
  );

  await page.goto(`/dashboard/performance/one-on-ones/${id}`);
  await page.getByRole("button", { name: "Change time" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Time")).toHaveValue("10:00");
  await dialog.getByLabel("Time").fill("15:45");
  await dialog.getByRole("button", { name: "Save time" }).click();

  const moved = new Date(((await sent).postDataJSON() as { scheduledFor: string }).scheduledFor);
  expect([moved.getHours(), moved.getMinutes()]).toEqual([15, 45]);
});
