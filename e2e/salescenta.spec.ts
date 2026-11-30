import type { Page } from "@playwright/test";

import { expect, settle, test } from "./support/app";

/*
 * SalesCenta on Settings > Integrations: the tile and sheet, then matching
 * ("Looks right", the odd ones) and "Who else will use SalesCenta?". The
 * API is answered here.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

const connection = {
  id: "sc1",
  provider: "salescenta",
  accountLabel: "Lekki Fashion",
  status: "active",
  lastError: null,
  lastErrorAt: null,
  lastSyncedAt: null,
  connectedAt: new Date().toISOString(),
};

const catalog = {
  settings: {
    calendar: {
      enabled: false,
      providers: { google_calendar: false, microsoft_calendar: false },
      features: { oneOnOnes: true, interviews: true, leave: true },
    },
    slack: { channelId: null, channelName: null, announcements: true, whosOutDaily: true, directMessages: true },
    calendar_feeds: { enabled: false, kinds: { whos_out: true, holidays: true, my_shifts: true } },
    google_workspace: { domain: null, verifiedAt: null, outOfOffice: false },
  },
  available: {
    google_calendar: false,
    microsoft_calendar: false,
    slack: true,
    salescenta: true,
    google_workspace: false,
    calendar_feeds: true,
  },
  people: {
    google_calendar: { connected: 0, needsAttention: 0 },
    microsoft_calendar: { connected: 0, needsAttention: 0 },
  },
  slack: null,
  salescenta: connection,
  workspace: null,
  canManage: true,
  comingSoon: ["google_calendar", "microsoft_calendar", "google_workspace"],
};

const stores = [
  { id: "s-lekki", name: "Lekki Store", isDefault: true },
  { id: "s-ikeja", name: "Ikeja Store", isDefault: false },
];
const roles = [
  { name: "owner", displayName: "Owner", isSystem: true },
  { name: "sales", displayName: "Sales", isSystem: true },
  { name: "sales_lead", displayName: "Sales lead", isSystem: true },
  { name: "manager", displayName: "Store manager", isSystem: true },
  { name: "staff", displayName: "Staff", isSystem: true },
  { name: "warehouse", displayName: "Warehouse", isSystem: false },
];

const pair = (employeeId: string, userId: string, name: string, extra: object = {}) => ({
  employeeId,
  userId,
  name,
  email: `${name.split(" ")[0].toLowerCase()}@example.com`,
  jobRoleTitle: "Sales Associate",
  salescentaName: name,
  salescentaRole: "Sales",
  salescentaActive: true,
  ...extra,
});

/** Before matching: two in both, two odd ones. */
const firstLook = {
  alreadyLinked: 0,
  confident: [pair("e-ada", "u-ada", "Ada Obi"), pair("e-bola", "u-bola", "Bola Ade")],
  odd: [
    { ...pair("e-chidi", "u-chidi", "Chidi Eze", { salescentaName: "Chidi Ezeh" }), reason: "name_differs" },
    { ...pair("e-dayo", "u-dayo", "Dayo Ola"), reason: "left_in_centahr" },
  ],
  whoElse: [],
  stores,
  roles,
};

/** After matching: who else, learned from the people just linked. */
const afterMatching = {
  alreadyLinked: 3,
  confident: [],
  odd: [],
  whoElse: [
    {
      employeeId: "e-efe",
      name: "Efe Udo",
      jobRoleTitle: "Sales Associate",
      officeName: "Lekki office",
      suggestion: {
        employeeId: "e-efe",
        preTick: true,
        strength: "strong",
        roleName: "sales",
        storeIds: ["s-lekki"],
        reason: "Like 2 others in Sales Associate",
      },
    },
    {
      employeeId: "e-femi",
      name: "Femi Bello",
      jobRoleTitle: "Driver",
      officeName: "Ikeja office",
      suggestion: {
        employeeId: "e-femi",
        preTick: false,
        strength: "none",
        roleName: null,
        storeIds: [],
        reason: null,
      },
    },
  ],
  stores,
  roles,
};

async function answer(page: Page, status: { linkedPeople?: number; openPrompts?: number } = {}) {
  let matched = false;
  await page.route("**/backend/api/integrations", (route) =>
    route.fulfill({ json: { status: "success", data: catalog } }),
  );
  // The calendar sheets on the page read this person's own connections.
  await page.route("**/backend/api/integrations/me", (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: { calendars: [], features: null, feeds: [], slack: { connected: false, directMessagesOn: true, mine: true } },
      },
    }),
  );
  await page.route("**/backend/api/integrations/salescenta", (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: {
          connection,
          linkedPeople: 0,
          pendingChanges: 0,
          failedChanges: [],
          openPrompts: 0,
          ...status,
        },
      },
    }),
  );
  await page.route("**/backend/api/integrations/salescenta/matches", (route) => {
    if (route.request().method() === "POST") {
      matched = true;
      return route.fulfill({ json: { status: "success", data: { linked: 2, switchedOff: 1 } } });
    }
    return route.fulfill({ json: { status: "success", data: matched ? afterMatching : firstLook } });
  });
  await page.route("**/backend/api/integrations/salescenta/access", (route) =>
    route.fulfill({ json: { status: "success", data: { queued: 2, declined: 0 } } }),
  );
  await page.route("**/backend/api/integrations/salescenta/options", (route) =>
    route.fulfill({ json: { status: "success", data: { connected: true, stores, roles } } }),
  );
}

/** What the suggestions endpoint says about one person. */
const suggested = (
  employeeId: string,
  name: string,
  extra: { status?: "new" | "existing" | "linked"; suggestion?: object | null } = {},
) => ({
  employeeId,
  name,
  jobRoleTitle: "Sales Associate",
  officeName: "Lekki office",
  current: true,
  status: extra.status ?? "new",
  existingUserId: extra.status === "existing" ? `u-${employeeId}` : null,
  suggestion:
    extra.suggestion === undefined
      ? {
          employeeId,
          preTick: true,
          strength: "strong",
          roleName: "sales",
          storeIds: ["s-lekki"],
          reason: "Like 2 others in Sales Associate",
        }
      : extra.suggestion,
});

async function answerSuggestions(page: Page, people: object[]) {
  await page.route("**/backend/api/integrations/salescenta/suggestions", (route) =>
    route.fulfill({ json: { status: "success", data: { people, stores, roles } } }),
  );
}

/** The step page reads who was just added from this tab's session storage. */
async function stash(page: Page, id: string, batch: object) {
  await page.addInitScript(
    ([key, value]) => sessionStorage.setItem(key, value),
    [`centa-salescenta-step:${id}`, JSON.stringify(batch)],
  );
}

test("the SalesCenta tile opens its sheet, which leads to matching", async ({ page }) => {
  await answer(page);
  await page.goto("/dashboard/settings/integrations");
  const tile = page.getByRole("button", { name: /SalesCenta/ });
  await expect(tile).toContainText("On");
  await expect(tile).toContainText("Lekki Fashion");

  await tile.click();
  await settle(page);
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText(/Next, check who works in both/)).toBeVisible();
  await sheet.getByRole("link", { name: "Match people" }).click();
  await expect(page).toHaveURL(/\/dashboard\/settings\/integrations\/salescenta\/match$/);
  await expect(page.getByRole("heading", { level: 1, name: "Match people" })).toBeVisible();
});

test("matching links the right people, then who else gets access", async ({ page }) => {
  await answer(page);
  await page.goto("/dashboard/settings/integrations/salescenta/match");

  // Step 1: in both, and the odd ones.
  await expect(page.getByRole("heading", { name: "2 people work in both" })).toBeVisible();
  await page.getByRole("listitem").filter({ hasText: "Bola Ade" }).getByRole("button", { name: "Not the same person" }).click();
  await expect(page.getByRole("heading", { name: "1 person works in both" })).toBeVisible();
  await expect(page.getByText("Same email, but called Chidi Ezeh in SalesCenta.")).toBeVisible();
  await page.getByRole("group", { name: "Chidi Eze: what to do" }).getByRole("button", { name: "Same person", exact: true }).click();
  await page.getByRole("group", { name: "Dayo Ola: what to do" }).getByRole("button", { name: "Switch off their access" }).click();

  const confirmed = page.waitForRequest(
    (request) => request.method() === "POST" && request.url().endsWith("/api/integrations/salescenta/matches"),
  );
  await page.getByRole("button", { name: "Link 2 people and switch off 1" }).click();
  expect((await confirmed).postDataJSON()).toEqual({
    links: [
      { employeeId: "e-ada", userId: "u-ada" },
      { employeeId: "e-chidi", userId: "u-chidi" },
    ],
    switchOff: [{ employeeId: "e-dayo", userId: "u-dayo" }],
  });
  await expect(page.getByText("2 people linked, 1 being switched off")).toBeVisible();

  // Step 2: who else, pre-ticked where the evidence is strong.
  await expect(page.getByRole("heading", { level: 1, name: "Who else will use SalesCenta?" })).toBeVisible();
  await expect(page.getByText("Like 2 others in Sales Associate")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /Efe Udo/ })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Femi Bello/ })).not.toBeChecked();

  // Ticking someone without a role or store holds the button back.
  await page.getByRole("checkbox", { name: /Femi Bello/ }).click();
  const give = page.getByRole("button", { name: "Give 2 people access" });
  await expect(give).toBeDisabled();
  await expect(page.getByText("Choose a role and store for Femi Bello.")).toBeVisible();

  await page.getByRole("combobox", { name: "What Femi Bello will do" }).click();
  await page.getByRole("option", { name: "Warehouse" }).click();
  await page.getByRole("combobox", { name: "Femi Bello’s store" }).click();
  await page.getByRole("option", { name: "Ikeja Store" }).click();
  await expect(give).toBeEnabled();

  const granted = page.waitForRequest(
    (request) => request.method() === "POST" && request.url().endsWith("/api/integrations/salescenta/access"),
  );
  await give.click();
  expect((await granted).postDataJSON()).toEqual({
    grants: [
      { employeeId: "e-efe", roleName: "sales", storeIds: ["s-lekki"] },
      { employeeId: "e-femi", roleName: "warehouse", storeIds: ["s-ikeja"] },
    ],
    declined: [],
  });
  await expect(page.getByText("2 people will get a SalesCenta invite")).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard\/settings\/integrations$/);
});

test("after the hire form: will they use SalesCenta?", async ({ page }) => {
  await answer(page);
  await answerSuggestions(page, [suggested("e-tola", "Tola Ade")]);
  await stash(page, "b-hire", { employeeIds: ["e-tola"], from: "hire", next: "/dashboard/employees" });

  await page.goto("/dashboard/employees/salescenta?batch=b-hire");
  await expect(page.getByRole("heading", { level: 1, name: "Will Tola use SalesCenta?" })).toBeVisible();
  await expect(page.getByText("Like 2 others in Sales Associate")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /Tola Ade/ })).toBeChecked();

  const granted = page.waitForRequest(
    (request) => request.method() === "POST" && request.url().endsWith("/api/integrations/salescenta/access"),
  );
  await page.getByRole("button", { name: "Give 1 person access" }).click();
  expect((await granted).postDataJSON()).toEqual({
    grants: [{ employeeId: "e-tola", roleName: "sales", storeIds: ["s-lekki"] }],
    declined: [],
  });
  await expect(page.getByText("1 person will get a SalesCenta invite")).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard\/employees$/);
});

test("after a bulk upload: who will use SalesCenta?", async ({ page }) => {
  await answer(page);
  await answerSuggestions(page, [
    // Already has a SalesCenta account, nothing learned for them yet.
    suggested("e-uche", "Uche Obi", { status: "existing", suggestion: null }),
    // Only a hint from their title: shown, not ticked.
    suggested("e-gift", "Gift Nwosu", {
      suggestion: {
        employeeId: "e-gift",
        preTick: false,
        strength: "hint",
        roleName: "sales",
        storeIds: [],
        reason: "Their job sounds like selling",
      },
    }),
  ]);
  await stash(page, "b-upload", {
    employeeIds: ["e-uche", "e-gift"],
    from: "upload",
    next: "/dashboard/employees",
  });

  await page.goto("/dashboard/employees/salescenta?batch=b-upload");
  await expect(page.getByRole("heading", { level: 1, name: "Who will use SalesCenta?" })).toBeVisible();
  await expect(page.getByText("2 people added in your upload")).toBeVisible();
  await expect(page.getByText("Has a SalesCenta account")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /Uche Obi/ })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Gift Nwosu/ })).not.toBeChecked();

  const give = page.getByRole("button", { name: "Give 1 person access" });
  await expect(give).toBeDisabled();
  await expect(page.getByText("Choose a role and store for Uche Obi.")).toBeVisible();
  await page.getByRole("combobox", { name: "What Uche Obi will do" }).click();
  await page.getByRole("option", { name: /Help in the shop/ }).click();
  await page.getByRole("combobox", { name: "Uche Obi’s store" }).click();
  await page.getByRole("option", { name: "Lekki Store" }).click();

  const granted = page.waitForRequest(
    (request) => request.method() === "POST" && request.url().endsWith("/api/integrations/salescenta/access"),
  );
  await give.click();
  // Unticked is remembered as "doesn't use SalesCenta".
  expect((await granted).postDataJSON()).toEqual({
    grants: [{ employeeId: "e-uche", roleName: "staff", storeIds: ["s-lekki"] }],
    declined: ["e-gift"],
  });
});

test("the sheet answers questions and corrects what it has learned", async ({ page }) => {
  await answer(page, { linkedPeople: 6, openPrompts: 1 });
  await page.route("**/backend/api/integrations/salescenta/prompts", (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: [
          {
            id: "p-1",
            employeeId: "e-ada",
            kind: "role",
            suggestedRole: "manager",
            suggestedStoreIds: [],
            reason: "Ada Obi is now Store Supervisor. Make them Run the store in SalesCenta too?",
            createdAt: new Date().toISOString(),
            firstName: "Ada",
            lastName: "Obi",
          },
        ],
      },
    }),
  );
  await page.route("**/backend/api/integrations/salescenta/prompts/p-1", (route) =>
    route.fulfill({ json: { status: "success", data: { accepted: true, queued: 1 } } }),
  );
  const learned = (setByYou: boolean) => [
    {
      jobRoleId: "j-sales",
      jobRoleTitle: "Sales Associate",
      roleName: setByYou ? "sales_lead" : "sales",
      people: 4,
      setByYou,
    },
    { jobRoleId: "j-driver", jobRoleTitle: "Driver", roleName: null, people: 3, setByYou: false },
  ];
  await page.route("**/backend/api/integrations/salescenta/learned", (route) =>
    route.fulfill({ json: { status: "success", data: learned(false) } }),
  );
  await page.route("**/backend/api/integrations/salescenta/learned/j-sales", (route) =>
    route.fulfill({ json: { status: "success", data: learned(true) } }),
  );

  await page.goto("/dashboard/settings/integrations");
  await page.getByRole("button", { name: /SalesCenta/ }).click();
  await settle(page);
  const sheet = page.getByRole("dialog");

  await expect(sheet.getByText("Ada Obi is now Store Supervisor.", { exact: false })).toBeVisible();
  const answered = page.waitForRequest((request) => request.url().endsWith("/api/integrations/salescenta/prompts/p-1"));
  await sheet.getByRole("button", { name: "Yes, change it" }).click();
  expect((await answered).postDataJSON()).toEqual({ accept: true });
  await expect(page.getByText("Sent to SalesCenta")).toBeVisible();

  await expect(sheet.getByRole("combobox", { name: "SalesCenta role for Driver" })).toHaveText("No access");
  const corrected = page.waitForRequest(
    (request) => request.method() === "PUT" && request.url().endsWith("/api/integrations/salescenta/learned/j-sales"),
  );
  await sheet.getByRole("combobox", { name: "SalesCenta role for Sales Associate" }).click();
  await page.getByRole("option", { name: "Lead sales" }).click();
  expect((await corrected).postDataJSON()).toEqual({ roleName: "sales_lead" });
  await expect(sheet.getByRole("button", { name: "Learn again" })).toBeVisible();
});

test("a profile shows SalesCenta and can give access", async ({ page }) => {
  await answer(page);
  await page.route("**/backend/api/employees/e-ada/full**", (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: {
          data: {
            core: {
              id: "e-ada",
              firstName: "Ada",
              lastName: "Obi",
              employeeNumber: "E-001",
              employmentStatus: "active",
              effectiveDate: "2024-01-15",
              probationEndDate: "2024-07-15",
              employeeManager: {
                id: "e-bola",
                firstName: "Bola",
                lastName: "Ade",
                email: "bola@example.com",
              },
              confirmed: true,
            },
            profile: {},
            history: [],
            dependents: [],
            certifications: [],
            compensation: {
              grossSalary: 350000,
              annualRent: 0,
              applyNhf: false,
              startDate: "2024-01-15",
            },
            finance: {
              bankName: "Access Bank",
              bankAccountName: "Ada Obi",
              bankAccountNumber: "0123456789",
              bankBranch: "",
              tin: "",
              pensionPin: "",
              nhfNumber: "",
            },
          },
        },
      },
    }),
  );
  await page.route("**/backend/api/integrations/salescenta/people/e-ada", (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: { connected: true, link: null, latestChange: null, prompts: [] },
      },
    }),
  );
  await answerSuggestions(page, [suggested("e-ada", "Ada Obi")]);

  await page.goto("/dashboard/employees/e-ada?tab=job");
  const card = page.getByRole("region", { name: "SalesCenta" });
  await expect(card.getByText("Not on SalesCenta")).toBeVisible();
  await card.getByRole("button", { name: "Give SalesCenta access" }).click();
  await settle(page);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Give Ada SalesCenta access" })).toBeVisible();

  // Company-wide, like an HR manager: run things at every store.
  await dialog.getByRole("combobox", { name: "What Ada Obi will do" }).click();
  await page.getByRole("option", { name: /Run the store/ }).click();
  await dialog.getByRole("combobox", { name: "Ada Obi’s store" }).click();
  await expect(page.getByRole("option", { name: /Including stores added later/ })).toBeVisible();
  await page.getByRole("option", { name: /All stores/ }).click();
  await expect(dialog.getByRole("combobox", { name: "Ada Obi’s store" })).toHaveText("All stores");

  const granted = page.waitForRequest(
    (request) => request.method() === "POST" && request.url().endsWith("/api/integrations/salescenta/access"),
  );
  await dialog.getByRole("button", { name: "Give 1 person access" }).click();
  expect((await granted).postDataJSON()).toEqual({
    grants: [
      {
        employeeId: "e-ada",
        roleName: "manager",
        storeIds: ["s-lekki", "s-ikeja"],
        allStores: true,
      },
    ],
    declined: [],
  });
  await expect(page.getByText("1 person will get a SalesCenta invite")).toBeVisible();
});
