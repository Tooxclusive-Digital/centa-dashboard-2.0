import type { Page } from "@playwright/test";

import { expect, sessionFor, settle, test } from "./support/app";

/*
 * Adding staff: one short form, the company's own spreadsheet, and then what
 * each person's record still needs, on the staff list and before payroll.
 */

test.use({ viewport: { width: 1440, height: 900 } });

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

type Answer = unknown | ((body: unknown) => unknown);

/** Answers these calls, and keeps the body of each one that sends something. */
async function answer(page: Page, answers: Record<string, Answer>) {
  const sent: { call: string; body: unknown }[] = [];
  await page.route("**/backend/api/**", (route) => {
    const request = route.request();
    const call = `${request.method()} ${new URL(request.url()).pathname.replace(/^\/backend\/api/, "")}`;
    if (!(call in answers)) return route.fallback();
    const isFile = (request.headers()["content-type"] ?? "").startsWith("multipart/");
    const body = request.method() === "GET" || isFile ? undefined : request.postDataJSON();
    if (request.method() !== "GET") sent.push({ call, body });
    const given = answers[call];
    const data = typeof given === "function" ? (given as (body: unknown) => unknown)(body) : given;
    return route.fulfill({ json: { status: "success", data } });
  });
  return sent;
}

const elements = {
  templates: [{ id: "t1", name: "Welcome" }],
  roles: [
    { id: "r1", name: "employee" },
    { id: "r2", name: "super_admin" },
  ],
  departments: [{ id: "d1", name: "Operations" }],
  jobRoles: [{ id: "j1", title: "Operations Manager" }],
  costCenters: [],
  payGroups: [{ id: "p1", name: "Monthly Staff" }],
  locations: [{ id: "l1", name: "Ikeja Office", isPrimary: true }],
};

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });

test.describe("one at a time", () => {
  /** Today, from the calendar. */
  async function pickToday(page: Page) {
    await button(page, "Pick a date").first().click();
    await page.getByRole("button", { name: /^Today, / }).click();
  }

  test("a name, email and start date are enough", async ({ page }) => {
    const sent = await answer(page, { "GET /company/company-elements": elements, "POST /employees/multi": "e1" });
    await page.goto("/dashboard/employees/invite");
    await settle(page);

    await button(page, "Add employee").first().click();
    for (const message of ["Add their first name", "Add their last name", "Add their work email address", "Add the date they start"]) {
      await expect(page.getByText(message, { exact: true })).toBeVisible();
    }
    expect(sent).toEqual([]);

    await page.getByLabel("First name").fill("Ada");
    await page.getByLabel("Last name").fill("Obi");
    await page.getByLabel("Work email").fill("ada@example.com");
    await pickToday(page);
    await button(page, "Add employee").first().click();

    await expect(page.getByText("Ada Obi added")).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard\/employees$/);
    expect(sent).toHaveLength(1);
    const body = sent[0].body as Record<string, unknown>;
    expect(body).toMatchObject({ firstName: "Ada", lastName: "Obi", email: "ada@example.com" });
    expect(body.employmentStartDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(body.onboardingTemplateId ?? "").toBe("");
  });

  test("onboarding tasks are a switch on the same form", async ({ page }) => {
    const sent = await answer(page, { "GET /company/company-elements": elements, "POST /employees/multi": "e1" });
    await page.goto("/dashboard/employees/invite");
    await settle(page);

    const tasks = page.getByRole("switch", { name: "Send onboarding tasks" });
    await expect(tasks).not.toBeChecked();
    await expect(page.getByText("Employment status", { exact: true })).toBeVisible();
    await tasks.click();
    // Their status is Onboarding now, so it isn't asked.
    await expect(page.getByText("Employment status", { exact: true })).toHaveCount(0);

    await page.getByLabel("First name").fill("Bola");
    await page.getByLabel("Last name").fill("Ade");
    await page.getByLabel("Work email").fill("bola@example.com");
    await pickToday(page);
    await button(page, "Add employee").first().click();
    await expect(page).toHaveURL(/\/dashboard\/employees\/onboarding$/);
    // The only set of tasks is chosen for them.
    expect(sent[0].body).toMatchObject({ onboardingTemplateId: "t1" });
  });
});

/** The bank knows 0123456789 at Access Bank, and no other account. */
async function bankKnowsOne(page: Page) {
  await page.route("**/backend/api/employee-finance/verify-account/**", (route) =>
    route.request().url().endsWith("/0123456789/044")
      ? route.fulfill({ json: { status: "success", data: { account_name: "ADA OBI" } } })
      : route.fulfill({ status: 400, json: { status: "error", error: { message: "Could not resolve account name" } } }),
  );
}

test.describe("the name on a bank account", () => {
  const lookingFailed = /We couldn’t look this account up/;

  test("goes when the account changes, so it can't be saved for another one", async ({ page }) => {
    const sent = await answer(page, { "GET /company/company-elements": elements, "POST /employees/multi": "e1" });
    await bankKnowsOne(page);
    await page.goto("/dashboard/employees/invite");
    await settle(page);
    await page.getByLabel("First name").fill("Ada");
    await page.getByLabel("Last name").fill("Obi");
    await page.getByLabel("Work email").fill("ada@example.com");
    await button(page, "Pick a date").first().click();
    await page.getByRole("button", { name: /^Today, / }).click();
    await button(page, /personal and bank/i).click();

    const number = page.getByLabel("Account number");
    const name = page.getByLabel("Account name");
    await page.getByRole("combobox", { name: "Bank", exact: true }).click();
    await page.getByRole("option", { name: "Access Bank", exact: true }).click();
    await number.fill("0123456789");
    await expect(name).toHaveValue("ADA OBI");

    // Gone as soon as the number changes, before the bank has answered.
    await number.fill("012345678");
    await expect(name).toHaveValue("");
    await number.fill("0123456780");
    await expect(page.getByText(lookingFailed)).toBeVisible();
    await expect(name).toHaveValue("");

    // A name typed for an account the bank can't find is kept.
    await name.fill("Ada N Obi");
    await button(page, "Add employee").first().click();
    await expect(page.getByText("Ada Obi added")).toBeVisible();
    expect(sent[0].body).toMatchObject({
      bankName: "Access Bank",
      bankAccountNumber: "0123456780",
      bankAccountName: "Ada N Obi",
    });
  });

  test("works the same on a new joiner's own form", async ({ page }) => {
    const hr = sessionFor("hr");
    await page.route("**/api/auth/session", (route) =>
      route.fulfill({ json: { ...hr, user: { ...hr.user, role: "employee", employmentStatus: "onboarding" } } }),
    );
    const field = (fieldKey: string, label: string, fieldType: string) => ({
      id: fieldKey, fieldKey, label, fieldType, required: true, tag: "finance",
    });
    const sent = await answer(page, {
      [`GET /onboarding/employees-onboarding/${hr.user.id}`]: {
        checklist: [
          {
            id: "c1", title: "Bank details", order: 1, status: "pending",
            fields: [
              field("bankName", "Bank", "select"),
              field("bankAccountNumber", "Account number", "text"),
              field("bankAccountName", "Account name", "text"),
            ],
          },
        ],
      },
      "POST /onboarding/employee": {},
    });
    await bankKnowsOne(page);
    await page.goto("/onboarding");
    await settle(page);

    const [number, name] = [page.getByRole("textbox").nth(0), page.getByRole("textbox").nth(1)];
    await page.getByRole("combobox").click();
    await page.getByRole("option", { name: "Access Bank", exact: true }).click();
    await number.fill("0123456780");
    await expect(page.getByText(lookingFailed)).toHaveCount(1);
    await number.fill("0123456789");
    await expect(name).toHaveValue("ADA OBI");
    await expect(page.getByText(lookingFailed)).toHaveCount(0);

    // Without a name for the new account, it isn't sent.
    await number.fill("0123456780");
    await expect(name).toHaveValue("");
    await button(page, "Finish").click();
    await expect(name).toBeFocused();
    expect(await name.evaluate((input: HTMLInputElement) => input.validity.valueMissing)).toBe(true);
    expect(sent).toEqual([]);

    await number.fill("0123456789");
    await expect(name).toHaveValue("ADA OBI");
    await button(page, "Finish").click();
    await expect.poll(() => sent.length).toBe(1);
    // The bank's name, as payroll prints it, not its code.
    expect(sent[0].body).toMatchObject({
      bankName: "Access Bank",
      bankAccountNumber: "0123456789",
      bankAccountName: "ADA OBI",
    });
  });
});

test("a spreadsheet is matched, checked and fixed before it's added", async ({ page }) => {
  const file = {
    headers: ["Surname", "Given Name", "E-mail", "Date Joined", "Dept", "Notes"],
    rows: [
      { Surname: "Eze", "Given Name": "Ngozi", "E-mail": "ngozi@example.com", "Date Joined": "06/06/2022", Dept: "Opperations", Notes: "x" },
      { Surname: "Danjuma", "Given Name": "Musa", "E-mail": "musa", "Date Joined": "17/08/2026", Dept: "Kitchen", Notes: "" },
    ],
  };
  type Sent = { rows: Record<string, string>[]; choices: { departments?: Record<string, string> } };
  const result = ({ rows, choices }: Sent) => {
    const known = (name: string) => name === "Operations" || Boolean(choices.departments?.[name]);
    const checked = rows.map((row, index) => {
      const bad = !row.email.includes("@");
      return {
        rowIndex: index + 1,
        name: `${row.firstName} ${row.lastName}`,
        email: row.email,
        action: bad ? "skip" : "add",
        startDate: "2026-01-05",
        department: row.department,
        warnings: [],
        ...(bad ? { error: "“musa” isn’t an email address." } : {}),
      };
    });
    const names = [...new Set(rows.map((row) => row.department))].filter((name) => !known(name));
    return {
      rows: checked,
      counts: { add: checked.filter((r) => r.action === "add").length, update: 0, skip: checked.filter((r) => r.action === "skip").length },
      newNames: {
        departments: names.map((name) => ({ name, rows: 1, ...(name === "Opperations" ? { suggestion: "Operations" } : {}) })),
        jobRoles: [],
        locations: [],
      },
    };
  };
  const sent = await answer(page, {
    "GET /company/company-elements": elements,
    "POST /employees/bulk/read": file,
    "POST /employees/bulk/check": (body: unknown) => result(body as Sent),
    "POST /employees/bulk/import": {
      successCount: 2,
      updatedCount: 0,
      createdEmployeeIds: ["e1", "e2"],
      invitedCount: 2,
      failedCount: 0,
      failedRows: [],
      warnings: [],
      addedNames: { departments: 1, jobRoles: 0, locations: 0 },
    },
  });

  await page.goto("/dashboard/employees");
  await settle(page);
  await page.getByRole("link", { name: "Upload employees" }).click();
  await expect(page.getByRole("heading", { name: "Upload employees" })).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: "staff.csv",
    // As Windows names a CSV once Excel is installed.
    mimeType: "application/vnd.ms-excel",
    buffer: Buffer.from("Surname\nEze"),
  });

  // The company's own headings are recognised; what isn't is left out.
  await expect(page.getByRole("combobox", { name: "What “Surname” is" })).toHaveText("Last name");
  await expect(page.getByRole("combobox", { name: "What “Date Joined” is" })).toHaveText("Start date");
  await expect(page.getByRole("combobox", { name: "What “Notes” is" })).toHaveText("Leave out");
  await button(page, "Check 2 people").click();

  // Phones get their own copy of each row, hidden here.
  const table = page.getByRole("table");
  await expect(table.getByText("“musa” isn’t an email address.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "This will create 2 departments" })).toBeVisible();
  await button(page, "Operations").click();
  await expect(page.getByRole("heading", { name: "This will create 1 department" })).toBeVisible();

  await button(page, "Edit row 2, Musa Danjuma").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("“musa” isn’t an email address.")).toBeVisible();
  await dialog.getByLabel("Email").fill("musa@example.com");
  await dialog.getByRole("button", { name: "Save row" }).click();
  await expect(table.getByText("“musa” isn’t an email address.")).toHaveCount(0);

  await button(page, "Add 2 people").click();
  await expect(page.getByRole("heading", { name: "2 people added" })).toBeVisible();
  await expect(page.getByText("2 people will get an email inviting them to sign in. We also created 1 department.")).toBeVisible();
  const imported = sent.find(({ call }) => call === "POST /employees/bulk/import")!.body as Sent;
  expect(imported.choices).toEqual({ departments: { Opperations: "Operations" } });
  expect(imported.rows[1].email).toBe("musa@example.com");
  expect(imported.rows[0]).not.toHaveProperty("Notes");
});

const staff = [
  { id: "e1", employeeNumber: "HR01", firstName: "Ada", lastName: "Obi", email: "ada@example.com", employmentStatus: "active", jobRole: null, department: null, annualGross: 0 },
  { id: "e2", employeeNumber: "HR02", firstName: "Bola", lastName: "Ade", email: "bola@example.com", employmentStatus: "active", jobRole: "Operations Manager", department: "Operations", annualGross: 2400000 },
];

test("the staff list says what's missing and where to add it", async ({ page }) => {
  await answer(page, {
    "GET /employees/all": staff,
    "GET /employees/missing-details": [{ id: "e1", missing: ["department", "jobRole", "salary", "bankAccount", "tin"] }],
  });
  await page.goto("/dashboard/employees");
  await settle(page);
  const table = page.getByRole("table");
  await expect(table.getByText("No job role")).toBeVisible();
  await expect(table.getByText("No salary")).toBeVisible();

  await page.getByRole("tab", { name: "Missing details (1)" }).click();
  await expect(table.getByText("Bola Ade")).toHaveCount(0);
  for (const [name, href] of [
    ["Add Department, job role for Ada Obi", "/dashboard/employees/e1/employment/edit"],
    ["Add Salary for Ada Obi", "/dashboard/employees/e1/compensation/edit"],
    ["Add Bank account, TIN for Ada Obi", "/dashboard/employees/e1/finance/edit"],
  ]) {
    await expect(page.getByRole("link", { name })).toHaveAttribute("href", href);
  }
});

test.describe("before payroll", () => {
  const readiness = (people: unknown[], leftOut: number) => ({ payDate: "2026-12-31", ready: 3, leftOut, people });

  test("lists who can't be paid yet, with a link to fix each", async ({ page }) => {
    await answer(page, {
      "GET /pay-schedules/next-pay-date": "2026-12-31",
      "GET /payroll/readiness": readiness(
        [
          { id: "e1", name: "Ada Obi", email: "ada@example.com", jobRole: null, department: null, missing: ["salary"], onboarding: false, leftOut: true },
          { id: "e3", name: "Chidi Eze", email: "chidi@example.com", jobRole: "Chef", department: "Kitchen", missing: [], onboarding: true, leftOut: true },
          { id: "e2", name: "Bola Ade", email: "bola@example.com", jobRole: "Chef", department: "Kitchen", missing: ["bankAccount"], onboarding: false, leftOut: false },
        ],
        2,
      ),
    });
    await page.goto("/dashboard/payroll");
    await settle(page);

    const list = page.getByRole("region", { name: "Sort out before you run payroll" });
    await expect(list.getByText("3 people will be paid. 2 people will be left out")).toBeVisible();
    await expect(list.getByRole("table").getByText("Left out", { exact: true })).toHaveCount(2);
    await expect(list.getByRole("link", { name: "Add Salary for Ada Obi" })).toHaveAttribute("href", "/dashboard/employees/e1/compensation/edit");
    await expect(list.getByRole("link", { name: /Chidi Eze is still onboarding/ })).toHaveAttribute("href", "/dashboard/employees/onboarding");
    // It doesn't stop the run.
    await expect(button(page, "Calculate payroll")).toBeEnabled();
  });

  test("says so when everyone can be paid", async ({ page }) => {
    await answer(page, {
      "GET /pay-schedules/next-pay-date": "2026-12-31",
      "GET /payroll/readiness": {
        ...readiness([], 0),
        startLater: [{ id: "e4", name: "Jan Starter", startDate: "2027-01-12" }],
      },
    });
    await page.goto("/dashboard/payroll");
    await expect(page.getByText("All 3 people are ready to be paid.")).toBeVisible();
    await expect(page.getByText("Jan Starter starts on 12 January 2027, so they aren’t in this run.")).toBeVisible();
  });
});
