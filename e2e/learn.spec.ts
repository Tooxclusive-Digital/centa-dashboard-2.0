import type { Page } from "@playwright/test";

import { expect, settle, signInAs, test } from "./support/app";

/*
 * Learn: HR assigns Centa's courses, fills in the company's rules and sees
 * who has finished; staff take their lessons from My learning.
 */

test.use({ viewport: { width: 1440, height: 900 } });

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

const SLUG = "salescenta-sales";
const picture = {
  on: "web",
  alt: "An unpaid invoice with Record payment to press.",
  path: "/sales/invoices/INV-000188",
  body: [
    { is: "head", title: "Invoice INV-000188", tag: { text: "Unpaid", tone: "amber" }, buttons: [{ text: "Record payment", main: true, mark: 2 }] },
    { is: "lines", items: [{ text: "Balance", value: "₦245,000", mark: 1 }] },
  ],
};
const slides = [
  {
    kind: "intro",
    title: "Record a bank transfer payment",
    text: "Only record money that has arrived.",
    when: "Money has arrived",
    facts: [
      { label: "Who does it", value: "Sales" },
      { label: "Where", value: "Sales, Invoices" },
      { label: "How long", value: "2 minutes" },
      { label: "Next", value: "Send the receipt" },
    ],
    flow: { stages: ["Invoice", "Paid"], to: "Paid" },
    picture,
  },
  {
    kind: "step",
    step: 1,
    steps: 1,
    title: "Open the invoice",
    points: ["Check the **balance** against the bank.", "Click **Record payment**."],
    picture,
    tip: "Part payments are fine.",
    careful: null,
  },
  { kind: "never", items: ["Never record a payment from a screenshot."] },
];

/** Answers Learn's API and keeps what was sent to it. */
async function learnApi(page: Page, answers: Record<string, unknown>) {
  const sent: { request: string; body: unknown }[] = [];
  await page.route("**/backend/api/learning/**", (route) => {
    const request = route.request();
    const name = `${request.method()} ${new URL(request.url()).pathname.replace(/^\/backend\/api\/learning/, "")}`;
    if (request.method() !== "GET") sent.push({ request: name, body: request.postDataJSON() });
    // Nothing is open to staff, unless a test says so.
    const answer = answers[name] ?? (name === "GET /my/open" ? [] : undefined);
    if (answer === undefined) return route.fulfill({ status: 404, json: { message: "Not found" } });
    const data = typeof answer === "function" ? answer(request.postDataJSON()) : answer;
    return route.fulfill({ json: { status: "success", data } });
  });
  return sent;
}

const libraryCourse = {
  slug: SLUG,
  title: "SalesCenta: Sales",
  category: "Sales",
  summary: "How sales staff take orders and payments.",
  audience: "Sales and Sales Lead",
  addedOn: "2026-12-21",
  colour: "teal",
  lessons: 2,
  open: false,
  assigned: 7,
  selfAssigned: 2,
  finished: 4,
  late: 1,
  rulesToFill: 1,
};

const course = {
  slug: SLUG,
  title: "SalesCenta: Sales",
  category: "Sales",
  summary: "How sales staff take orders and payments.",
  audience: "Sales and Sales Lead",
  colour: "teal",
  suggestedRoles: ["sales"],
  open: false,
  certificates: true,
  standing: [
    { id: "a1", audience: "roles", roles: ["Cashier"], dueDays: 7, dueOn: null, createdAt: "2026-12-01T09:00:00.000Z" },
  ],
  lessons: [
    { code: "S-05", title: "Issue the invoice", when: "The order is agreed", rules: "none", picture },
    { code: "S-06", title: "Record a bank transfer payment", when: "Money has arrived", rules: "to_fill", picture },
  ],
};

const audience = {
  everyone: 24,
  roles: [
    { id: "r1", title: "Accountant", people: 2 },
    { id: "r2", title: "Sales Lead", people: 1 },
    { id: "r3", title: "Sales Representative", people: 5 },
  ],
};

const person = (id: string, name: string, more: object) => ({
  employeeId: id,
  name,
  avatarUrl: null,
  jobRole: "Sales Representative",
  department: "Sales",
  status: "in_progress",
  done: 1,
  total: 2,
  answered: 2,
  rightFirstTime: 1,
  assignedOn: "2026-12-01",
  selfAssigned: false,
  dueOn: "2026-12-31",
  completedAt: null,
  hasCertificate: false,
  remindedToday: false,
  ...more,
});

const people = [
  person("e1", "Chidi Okafor", { status: "finished", done: 2, answered: 4, rightFirstTime: 4, completedAt: "2026-12-08T10:00:00.000Z", hasCertificate: true }),
  person("e2", "Ibrahim Sani", { status: "late", dueOn: "2026-12-10" }),
  person("e3", "Grace Effiong", { status: "not_started", done: 0, answered: 0, rightFirstTime: 0 }),
];

test("HR: the library shows the figures and how each course is going, and takes suggestions", async ({ page }) => {
  const sent = await learnApi(page, { "GET /courses": [libraryCourse, { ...libraryCourse, slug: "salescenta-till", title: "Handling a complaint", category: "Customer service", addedOn: "2026-12-01", assigned: 0, selfAssigned: 0, finished: 0, late: 0 }], "GET /report": [...people, person("e4", "Musa Danladi", { selfAssigned: true, dueOn: null, answered: 0, rightFirstTime: 0 })].map((p) => ({ ...p, course: { slug: SLUG, title: "SalesCenta: Sales" } })), "POST /suggestions": { sent: true } });
  await page.goto("/dashboard/learning");
  await settle(page);

  const stat = (name: string) => page.getByRole("region", { name, exact: true });
  await expect(stat("Courses assigned")).toContainText("3To 3 people");
  await expect(stat("Lessons completed")).toContainText("4Of 8 in total");
  await expect(stat("Overdue")).toContainText("1");
  await expect(stat("Right first time")).toContainText("83%Of 6 answers");
  await expect(page.getByRole("columnheader")).toHaveText(["", "Course", "Category", "Assigned", "Self-assigned", "Completed", "Overdue", "Actions"]);
  const cells = page.getByRole("row", { name: /SalesCenta: Sales/ }).getByRole("cell");
  await expect(cells.nth(2)).toHaveText("Sales");
  await expect(cells.nth(3)).toHaveText("7");
  await expect(cells.nth(3).getByRole("link")).toHaveAttribute("href", `/dashboard/learning/${SLUG}/people`);
  await expect(cells.nth(4)).toHaveText("2");
  await expect(cells.nth(5)).toHaveText("4");
  await expect(cells.nth(6)).toHaveText("1");
  await expect(page.getByText("2 total record(s)")).toBeVisible();
  const inCategory = async (name: string) => {
    await page.getByRole("combobox", { name: "Category" }).click();
    await page.getByRole("option", { name }).click();
  };
  await inCategory("Customer service");
  await expect(page.getByText("1 total record(s)")).toBeVisible();
  await expect(page.getByRole("link", { name: "Handling a complaint" })).toBeVisible();
  await inCategory("All categories");
  await expect(page.getByRole("link", { name: "Completion report" })).toHaveAttribute("href", "/dashboard/reports/learning/completion");

  await page.getByRole("button", { name: "Suggest a course" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Send" })).toBeDisabled();
  await dialog.getByLabel("What should it teach?").fill("Food hygiene for kitchen staff");
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog).toHaveCount(0);
  expect(sent).toEqual([{ request: "POST /suggestions", body: { message: "Food hygiene for kitchen staff" } }]);
});

test("HR: a course is assigned in its settings and its lessons play in a window, without leaving the list", async ({ page }) => {
  const sent = await learnApi(page, {
    "GET /courses": [libraryCourse],
    "GET /report": [],
    // As long as the longest course, to see how tall the window gets.
    [`GET /courses/${SLUG}`]: { ...course, lessons: [...course.lessons, ...Array.from({ length: 11 }, (_, i) => ({ ...course.lessons[0], code: `X-${i}` }))] },
    "GET /audience": audience,
    "POST /assignments": { assigned: 6, already: 0 },
    [`GET /courses/${SLUG}/lessons/S-06`]: {
      course: { slug: SLUG, title: "SalesCenta: Sales", colour: "teal" },
      code: "S-06",
      title: "Record a bank transfer payment",
      slides,
      questions: [{ id: "S-06-1", ask: "A customer sends a screenshot. What do you do?", options: ["Record it", "Check the bank first"], right: 1, why: "Only the bank shows it arrived.", hint: "Screenshots can be faked." }],
    },
  });
  await page.goto("/dashboard/learning");
  await settle(page);

  await page.getByRole("button", { name: "Settings for SalesCenta: Sales" }).click();
  const sheet = page.getByRole("dialog", { name: "SalesCenta: Sales settings" });
  await sheet.getByRole("button", { name: "Assign to 6 people" }).click();
  await expect(page.getByText("Assigned to 6 people.")).toBeVisible();
  await expect(sheet).toHaveCount(0);
  expect(sent).toHaveLength(1);

  await page.getByRole("button", { name: "View SalesCenta: Sales" }).click();
  const window = page.getByRole("dialog", { name: "SalesCenta: Sales", exact: true });
  await expect(window.getByRole("button", { name: /^Play / })).toHaveCount(13);
  await settle(page);
  expect((await window.boundingBox())!.height).toBeLessThan(560);
  await window.getByRole("button", { name: "Play S-06 Record a bank transfer payment" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Record a bank transfer payment" })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { level: 1, name: "Open the invoice" })).toBeFocused();
  await page.getByRole("button", { name: "Back to the lessons" }).click();
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(window.getByRole("button", { name: "Play S-06 Record a bank transfer payment" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(window).toHaveCount(0);
  await expect(page).toHaveURL(/\/dashboard\/learning$/);

  // On a phone the list, the sheet and the window all stay on the screen.
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  for (const name of ["Settings for SalesCenta: Sales", "View SalesCenta: Sales"]) {
    await page.getByRole("button", { name }).click();
    await settle(page);
    const box = (await page.getByRole("dialog").boundingBox())!;
    expect(box.x, name).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, name).toBeLessThanOrEqual(375);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
});

test("HR: a course is opened to staff, and its certificate turned off, in its settings", async ({ page }) => {
  let open = false;
  let certificates = true;
  const sent = await learnApi(page, {
    "GET /courses": () => [{ ...libraryCourse, open }],
    "GET /report": [],
    [`GET /courses/${SLUG}`]: () => ({ ...course, open, certificates }),
    [`PUT /courses/${SLUG}/certificates`]: (body: { on: boolean }) => {
      certificates = body.on;
      return body;
    },
    "GET /audience": audience,
    [`PUT /courses/${SLUG}/open`]: (body: { open: boolean }) => {
      open = body.open;
      return body;
    },
  });
  await page.goto("/dashboard/learning");
  await settle(page);

  await page.getByRole("button", { name: "Settings for SalesCenta: Sales" }).click();
  const sheet = page.getByRole("dialog", { name: "SalesCenta: Sales settings" });
  const setting = sheet.getByRole("switch", { name: "Open to staff" });
  await expect(setting).not.toBeChecked();
  await setting.click();
  await expect(page.getByText("Open to staff. They’ll find it in My learning")).toBeVisible();
  await expect(setting).toBeChecked();
  await setting.click();
  await expect(page.getByText("Closed to staff. Anyone who has started keeps it")).toBeVisible();
  await expect(setting).not.toBeChecked();

  const certificate = sheet.getByRole("switch", { name: "Give a certificate" });
  await expect(certificate).toBeChecked();
  await certificate.click();
  await expect(page.getByText("Certificates are off. Anyone who has one keeps it")).toBeVisible();
  await expect(certificate).not.toBeChecked();
  expect(sent.map((s) => s.body)).toEqual([{ open: true }, { open: false }, { on: false }]);
});

test("HR: ticked courses are assigned or opened together", async ({ page }) => {
  const till = { ...libraryCourse, slug: "salescenta-till", title: "SalesCenta: Till", rulesToFill: 0 };
  const stock = { ...libraryCourse, slug: "salescenta-inventory", title: "SalesCenta: Inventory", category: "Inventory" };
  const open = new Set<string>();
  const switched = (slug: string) => (body: { open: boolean }) => {
    if (body.open) open.add(slug);
    else open.delete(slug);
    return body;
  };
  const sent = await learnApi(page, {
    "GET /courses": () => [libraryCourse, till, stock].map((one) => ({ ...one, open: open.has(one.slug) })),
    "GET /report": [],
    "GET /audience": audience,
    "POST /assignments": { assigned: 24, already: 0 },
    [`PUT /courses/${SLUG}/open`]: switched(SLUG),
    "PUT /courses/salescenta-inventory/open": switched("salescenta-inventory"),
  });
  await page.goto("/dashboard/learning");
  await settle(page);
  const tick = (name: string) => page.getByRole("row", { name: new RegExp(name) }).getByRole("checkbox");
  const button = (name: string) => page.getByRole("button", { name, exact: true });

  // A tick stays with its course, whichever category is showing.
  await expect(button("Assign")).toHaveCount(0);
  await tick("SalesCenta: Sales").click();
  const inCategory = async (name: string) => {
    await page.getByRole("combobox", { name: "Category" }).click();
    await page.getByRole("option", { name }).click();
  };
  await inCategory("Inventory");
  await expect(tick("SalesCenta: Inventory")).not.toBeChecked();
  await inCategory("All categories");
  await expect(tick("SalesCenta: Sales")).toBeChecked();
  await tick("SalesCenta: Inventory").click();
  await expect(page.getByText("2 selected")).toBeVisible();

  // With the buttons showing, the page still fits, and so do the table's columns.
  for (const width of [1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await settle(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `page at ${width}`).toBeLessThanOrEqual(width);
    const over = await page.getByRole("table").evaluate((table) => table.scrollWidth - table.parentElement!.clientWidth);
    expect(over, `table at ${width}`).toBeLessThanOrEqual(0);
  }

  await button("Assign").click();
  const sheet = page.getByRole("dialog", { name: "Assign 2 courses" });
  await expect(sheet.getByRole("list", { name: "Courses" }).getByRole("listitem")).toHaveCount(2);
  await expect(sheet.getByRole("link", { name: "1 still needs your company rules" }).first()).toHaveAttribute("href", `/dashboard/learning/${SLUG}/rules`);
  // Courses for different roles: none is guessed.
  await expect(sheet.getByRole("button", { name: "Assign", exact: true })).toBeDisabled();
  await sheet.getByRole("radio", { name: /Everyone/ }).check();
  await sheet.getByRole("button", { name: "Assign 2 courses to 24 people" }).click();
  await expect(page.getByText("Assigned 2 courses to 24 people.")).toBeVisible();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByText("2 selected")).toHaveCount(0);
  expect(sent).toEqual([
    {
      request: "POST /assignments",
      body: { slugs: [SLUG, "salescenta-inventory"], audience: "everyone", dueDays: 14, remind: true, askAgain: true },
    },
  ]);

  await tick("SalesCenta: Sales").click();
  await tick("SalesCenta: Inventory").click();
  await expect(button("Close to staff")).toBeDisabled();
  await button("Open to staff").click();
  await expect(page.getByText("2 courses open to staff. They’ll find them in My learning")).toBeVisible();
  await expect(page.getByText("2 selected")).toHaveCount(0);
  expect([...open].sort()).toEqual(["salescenta-inventory", SLUG]);

  // On a phone each course has its own tick, and the buttons wrap.
  await page.setViewportSize({ width: 375, height: 800 });
  const phoneTick = page.getByRole("checkbox", { name: "Select SalesCenta: Sales" });
  await phoneTick.click();
  await expect(phoneTick).toBeChecked();
  await expect(button("Open to staff")).toBeDisabled();
  await expect(button("Close to staff")).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("HR: assigning starts on the roles a course is for, and can be stopped for new people", async ({ page }) => {
  const sent = await learnApi(page, {
    [`GET /courses/${SLUG}`]: course,
    "GET /audience": audience,
    "POST /assignments": { assigned: 6, already: 0 },
    "DELETE /assignments/a1": {},
  });
  await page.goto(`/dashboard/learning/${SLUG}`);
  await settle(page);

  await expect(page.getByRole("heading", { level: 1, name: "SalesCenta: Sales" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to Learn" })).toHaveAttribute("href", "/dashboard/learning");
  const settings = page.getByRole("button", { name: "Course settings" });
  await settings.click();
  await expect(page.getByRole("dialog", { name: "SalesCenta: Sales settings" })).toBeVisible();
  await expect(page.getByText("1 lesson still needs your company rules")).toBeVisible();

  // Both sales roles are ticked; the accountant isn't.
  await expect(page.getByRole("radio", { name: /By job role/ })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Sales Representative/ })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Accountant/ })).not.toBeChecked();
  await page.getByRole("checkbox", { name: /Sales Lead/ }).click();
  await page.getByRole("switch", { name: "Send reminders" }).click();
  await page.getByRole("button", { name: "Assign to 5 people" }).click();
  await expect(page.getByText("Assigned to 6 people.")).toBeVisible();
  expect(sent[0]).toEqual({
    request: "POST /assignments",
    body: { slugs: [SLUG], audience: "roles", jobRoleIds: ["r3"], dueDays: 14, remind: false, askAgain: true },
  });

  // Assigning closes the settings, wherever they were opened from.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await settings.click();
  await page.getByRole("radio", { name: /People I choose/ }).check();
  await expect(page.getByRole("button", { name: "Assign", exact: true })).toBeDisabled();
  // The picker opens in a narrow column at the edge: it stays on the screen, on phones too.
  for (const width of [1440, 1280, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.getByRole("button", { name: "Add people" }).click();
    const search = page.getByPlaceholder("Search by name, email or number");
    const picker = page.getByRole("dialog").filter({ has: search }).last();
    await expect(search).toBeVisible();
    await settle(page);
    const box = (await picker.boundingBox())!;
    expect(box.x, `left at ${width}`).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, `right at ${width}`).toBeLessThanOrEqual(width);
    await page.keyboard.press("Escape");
    await expect(search).toHaveCount(0);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("radio", { name: /Everyone/ }).check();
  await expect(page.getByRole("button", { name: "Assign to 24 people" })).toBeEnabled();

  await page.getByRole("button", { name: "Stop for Cashier" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  expect(sent[1].request).toBe("DELETE /assignments/a1");

  // On to the rules: the tab changes, and the settings don't stay in the way.
  await page.getByRole("link", { name: "Fill them in" }).click();
  await expect(page).toHaveURL(new RegExp(`/dashboard/learning/${SLUG}/rules$`));
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("HR: company rules are filled in, seen as staff see them, and saved together", async ({ page }) => {
  const blank = (key: string, label: string, value: string | null) => ({ key, label, example: "Sales Lead", value });
  const sent = await learnApi(page, {
    [`GET /courses/${SLUG}`]: course,
    [`GET /courses/${SLUG}/rules`]: [
      { code: "S-04", title: "Make a quote", filled: true, lines: [[{ text: "Quotes are valid for " }, blank("days", "Days a quote is valid", "7"), { text: " days." }]] },
      {
        code: "S-06",
        title: "Record a bank transfer payment",
        filled: false,
        lines: [[{ text: "Transfers above " }, blank("above", "Amount to check above", "₦500,000"), { text: " are checked by " }, blank("by", "Who checks", null), { text: "." }]],
      },
    ],
    [`PUT /courses/${SLUG}/rules`]: { changed: ["S-06"] },
  });
  await page.goto(`/dashboard/learning/${SLUG}/rules#S-06`);
  await settle(page);

  await expect(page.getByText("1 of 2 lessons filled in")).toBeVisible();
  const save = page.getByRole("button", { name: "Save rules" });
  await expect(save).toBeDisabled();
  await expect(page.getByText("not set yet")).toBeVisible();

  await page.getByRole("textbox", { name: "Who checks" }).fill("Shop manager");
  await expect(page.getByRole("strong").filter({ hasText: "Shop manager" })).toBeVisible();
  await expect(page.getByText("not set yet")).toHaveCount(0);
  await save.click();
  await expect(page.getByText("Company rules saved")).toBeVisible();
  await expect(save).toBeDisabled();
  expect(sent).toEqual([
    {
      request: `PUT /courses/${SLUG}/rules`,
      body: { lessons: [{ code: "S-06", values: { above: "₦500,000", by: "Shop manager" } }] },
    },
  ]);
});

test("HR: people on a course, filtered, reminded and taken off", async ({ page }) => {
  const picked = person("e4", "Musa Danladi", { selfAssigned: true, dueOn: null });
  const sent = await learnApi(page, {
    [`GET /courses/${SLUG}`]: course,
    [`GET /courses/${SLUG}/people`]: { people: [...people, picked], missed: [{ code: "S-06", ask: "A customer sends a screenshot. What do you do?", answered: 5, wrong: 3 }] },
    [`POST /courses/${SLUG}/remind`]: { reminded: 1 },
    [`DELETE /courses/${SLUG}/people/e3`]: {},
  });
  await page.goto(`/dashboard/learning/${SLUG}/people`);
  await settle(page);

  await expect(page.getByRole("region", { name: "Finished" })).toContainText("Of 4 people");
  await expect(page.getByText("3 of 5 people")).toBeVisible();
  const row = (name: string) => page.getByRole("row", { name: new RegExp(name) });
  await expect(row("Chidi Okafor")).toContainText("Finished 8 Dec");
  // Musa chose it, so there's no date, and reminding everyone leaves them out.
  await expect(row("Musa Danladi")).toContainText("Self-assigned");
  await expect(page.getByRole("button", { name: "Remind 2 people" })).toBeVisible();
  await page.getByRole("button", { name: "Assign more people" }).click();
  await expect(page.getByRole("dialog", { name: "SalesCenta: Sales settings" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Download certificates" })).toBeVisible();

  await page.getByRole("group", { name: "Status" }).getByRole("button", { name: /Late/ }).click();
  await expect(row("Ibrahim Sani")).toBeVisible();
  await expect(row("Grace Effiong")).toHaveCount(0);
  await page.getByRole("button", { name: "Actions for Ibrahim Sani" }).click();
  await page.getByRole("menuitem", { name: "Remind" }).click();
  await expect(page.getByText("Reminded 1 person")).toBeVisible();

  await page.getByRole("group", { name: "Status" }).getByRole("button", { name: /All/ }).click();
  await page.getByRole("button", { name: "Actions for Grace Effiong" }).click();
  await page.getByRole("menuitem", { name: "Take off this course" }).click();
  await page.getByRole("alertdialog", { name: "Take Grace Effiong off this course?" }).getByRole("button", { name: "Take off" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  expect(sent).toEqual([
    { request: `POST /courses/${SLUG}/remind`, body: { employeeIds: ["e2"] } },
    { request: `DELETE /courses/${SLUG}/people/e3`, body: null },
  ]);
});

test("HR: a course's lessons are in a table, and play over it with the answers marked", async ({ page }) => {
  const sent = await learnApi(page, {
    [`GET /courses/${SLUG}`]: course,
    "GET /audience": audience,
    [`GET /courses/${SLUG}/lessons/S-06`]: {
      course: { slug: SLUG, title: "SalesCenta: Sales", colour: "teal" },
      code: "S-06",
      title: "Record a bank transfer payment",
      slides,
      questions: [{ id: "S-06-1", ask: "A customer sends a screenshot. What do you do?", options: ["Record it", "Check the bank first"], right: 1, why: "Only the bank shows it arrived.", hint: "Screenshots can be faked." }],
    },
  });
  await page.goto(`/dashboard/learning/${SLUG}`);
  await settle(page);

  const row = (name: string) => page.getByRole("row", { name: new RegExp(name) });
  await expect(page.getByRole("columnheader")).toHaveText(["Lesson", "When staff need it", "Company rules", "Play"]);
  await expect(page.getByText("2 total record(s)")).toBeVisible();
  await expect(row("Issue the invoice")).toContainText("None needed");
  await expect(row("Record a bank transfer").getByRole("link", { name: /To fill in/ })).toHaveAttribute("href", `/dashboard/learning/${SLUG}/rules#S-06`);
  for (const width of [768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const over = await page.getByRole("table").evaluate((table) => table.scrollWidth - table.parentElement!.clientWidth);
    expect(over, `at ${width}`).toBeLessThanOrEqual(0);
  }
  const play = page.getByRole("button", { name: "Play S-06 Record a bank transfer payment" });
  await play.click();
  const player = page.getByRole("dialog");

  await expect(page.getByText("This is a preview")).toBeVisible();
  await player.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Open the invoice" })).toBeFocused();
  await expect(page.getByRole("list").filter({ hasText: "Click Record payment." })).toBeVisible();
  await expect(page.getByRole("img", { name: "An unpaid invoice with Record payment to press." })).toBeVisible();
  await player.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Start the questions" }).click();
  await page.getByRole("button", { name: "Record it" }).click();
  await expect(page.getByText("Screenshots can be faked.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Finish lesson" })).toBeDisabled();
  await page.getByRole("button", { name: "Check the bank first" }).click();
  await expect(page.getByText("Only the bank shows it arrived.")).toBeVisible();
  await page.getByRole("button", { name: "Finish lesson" }).click();
  // Back in the list where they were.
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(play).toBeFocused();
  // Anywhere on the row plays it too.
  await row("Record a bank transfer").getByText("Money has arrived").click();
  await expect(page.getByText("This is a preview")).toBeVisible();
  await page.getByRole("button", { name: "Back to the lessons" }).click();
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`/dashboard/learning/${SLUG}$`));

  await page.setViewportSize({ width: 375, height: 800 });
  await expect(play).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  expect(sent).toEqual([]);
});

test("staff: My learning, a lesson with its question, and the certificate at the end", async ({ page }) => {
  await signInAs(page, "employee");
  const mine = {
    slug: SLUG,
    title: "SalesCenta: Sales",
    colour: "teal",
    picture,
    summary: "How sales staff take orders and payments.",
    status: "in_progress",
    done: 1,
    total: 2,
    changed: 0,
    dueOn: "2026-12-31",
    completedAt: null,
    hasCertificate: false,
    next: { code: "S-06", title: "Record a bank transfer payment" },
  };
  const sent = await learnApi(page, {
    "GET /my": [mine],
    [`GET /my/${SLUG}`]: {
      ...mine,
      lessons: [
        { code: "S-05", title: "Issue the invoice", when: "The order is agreed", done: true, changed: false, picture },
        { code: "S-06", title: "Record a bank transfer payment", when: "Money has arrived", done: false, changed: false, picture },
      ],
    },
    [`GET /my/${SLUG}/lessons/S-06`]: {
      course: { slug: SLUG, title: "SalesCenta: Sales", colour: "teal" },
      code: "S-06",
      title: "Record a bank transfer payment",
      done: false,
      changed: false,
      slides,
      questions: [{ id: "S-06-1", ask: "A customer sends a screenshot. What do you do?", options: ["Record it", "Check the bank first"], answered: null }],
    },
    [`POST /my/${SLUG}/lessons/S-06/answers`]: ({ choice }: { choice: number }) =>
      choice === 1 ? { right: true, text: "Only the bank shows it arrived." } : { right: false, text: "Screenshots can be faked." },
    [`POST /my/${SLUG}/lessons/S-06/finish`]: { ...mine, status: "finished", done: 2, completedAt: "2026-12-21T10:00:00.000Z", hasCertificate: true, next: null, finishedNow: true },
  });

  await page.goto("/ess/learning");
  await settle(page);
  const card = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: "SalesCenta: Sales" }) });
  await expect(card).toContainText("Lessons1 of 2");
  await expect(card).toContainText("Due date31 Dec");
  await card.getByRole("link", { name: "SalesCenta: Sales" }).click();

  // The course: its lessons in a table, and a way back.
  await expect(page.getByRole("heading", { level: 1, name: "SalesCenta: Sales" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to My learning" })).toHaveAttribute("href", "/ess/learning");
  const row = (name: string) => page.getByRole("row", { name: new RegExp(name) });
  await expect(row("Issue the invoice")).toContainText("Done");
  await expect(page.getByText("2 total record(s)")).toBeVisible();
  await expect(row("Record a bank transfer payment")).toContainText("Next");
  await expect(row("Record a bank transfer payment")).toContainText("Money has arrived");
  await row("Record a bank transfer payment").getByText("Money has arrived").click();

  await expect(page.getByRole("heading", { level: 1, name: "Record a bank transfer payment" })).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Never" })).toBeVisible();
  await page.getByRole("button", { name: "Start the questions" }).click();
  await page.getByRole("button", { name: "Record it" }).click();
  await expect(page.getByText("Screenshots can be faked.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Finish lesson" })).toBeDisabled();
  await page.getByRole("button", { name: "Check the bank first" }).click();
  await page.getByRole("button", { name: "Finish lesson" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "You’ve finished the course" })).toBeFocused();
  await expect(page.getByText("Your certificate is ready.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Certificate" })).toBeVisible();
  expect(sent.map((s) => s.body)).toEqual([{ question: "S-06-1", choice: 0 }, { question: "S-06-1", choice: 1 }, null]);
});

test("a lesson plays like a slideshow: over the whole window, by keyboard, with every slide to jump to", async ({ page }) => {
  await signInAs(page, "employee");
  await learnApi(page, {
    [`GET /my/${SLUG}/lessons/S-06`]: {
      course: { slug: SLUG, title: "SalesCenta: Sales", colour: "teal" },
      code: "S-06",
      title: "Record a bank transfer payment",
      done: false,
      changed: false,
      slides,
      questions: [{ id: "S-06-1", ask: "A customer sends a screenshot. What do you do?", options: ["Record it", "Check the bank first"], answered: null }],
    },
    [`GET /my/${SLUG}`]: { slug: SLUG, title: "SalesCenta: Sales", colour: "teal", picture, summary: "", status: "in_progress", done: 0, total: 1, changed: 0, dueOn: "2026-12-31", completedAt: null, hasCertificate: false, next: { code: "S-06", title: "Record a bank transfer payment" }, lessons: [{ code: "S-06", title: "Record a bank transfer payment", when: "Money has arrived", done: false, changed: false, picture }] },
  });
  await page.goto(`/ess/learning/${SLUG}/S-06`);
  await settle(page);
  const title = (name: string) => page.getByRole("heading", { level: 1, name });
  await expect(title("Record a bank transfer payment")).toBeVisible();

  // The slide takes most of the window, and nothing of the app shows round it.
  const box = (await page.getByRole("article").boundingBox())!;
  expect(box.width).toBeGreaterThan(1200);
  expect(box.width / box.height).toBeCloseTo(16 / 9, 1);
  const covered = () => {
    const at = (x: number, y: number) => Boolean(document.elementFromPoint(x, y)?.closest('[role="dialog"]'));
    return at(20, 300) && at(300, 20) && at(700, 880);
  };
  expect(await page.evaluate(covered)).toBe(true);

  await page.keyboard.press("ArrowRight");
  await expect(title("Open the invoice")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(title("Never")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(title("Open the invoice")).toBeFocused();

  await page.getByRole("button", { name: "All slides" }).click();
  await expect(page.getByRole("button", { name: "Slide 2: Open the invoice" })).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("Escape");
  await expect(title("Open the invoice")).toBeVisible();
  await page.getByRole("button", { name: "All slides" }).click();
  await page.getByRole("button", { name: "Question 1" }).click();
  await expect(title("A customer sends a screenshot. What do you do?")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(title("A customer sends a screenshot. What do you do?")).toBeVisible();

  // On a phone the slide reads top to bottom, and nothing runs off the side.
  await page.setViewportSize({ width: 375, height: 760 });
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(title("Open the invoice")).toBeVisible();
  const phone = (await page.getByRole("article").boundingBox())!;
  expect(phone.width).toBeLessThanOrEqual(375);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  await page.getByRole("button", { name: "Back to the course" }).click();
  await expect(page).toHaveURL(new RegExp(`/ess/learning/${SLUG}$`));
  await expect(page.getByRole("link", { name: /S-06.*Record a bank transfer payment/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("My learning fits four courses in a row, lists them in a log, and stacks on a phone", async ({ page }) => {
  await signInAs(page, "employee");
  const one = { colour: "teal", picture, summary: "", status: "in_progress", done: 1, total: 13, changed: 0, dueOn: "2026-12-31", completedAt: null, hasCertificate: false, next: null };
  const names = ["Sales", "Till", "Sales Lead", "Inventory"].map((name) => `SalesCenta: ${name}`);
  await learnApi(page, { "GET /my": names.map((title, i) => ({ ...one, title, slug: `course-${i}`, status: ["late", "in_progress", "not_started", "finished"][i] })) });
  await page.goto("/ess/learning");
  await settle(page);
  // The tabs are on the title's row, at its far end.
  const title = (await page.getByRole("heading", { level: 1, name: "My learning" }).boundingBox())!;
  const tabs = (await page.getByRole("navigation", { name: "My learning" }).boundingBox())!;
  expect(Math.abs(title.y + title.height / 2 - (tabs.y + tabs.height / 2))).toBeLessThan(4);
  expect(tabs.x).toBeGreaterThan(title.x + title.width);

  // The same courses as a list, in the second tab.
  await page.getByRole("navigation", { name: "My learning" }).getByRole("link", { name: "Training log" }).click();
  await expect(page).toHaveURL(/\/ess\/learning\/log$/);
  const row = (name: string) => page.getByRole("row", { name: new RegExp(`${name} `) });
  await expect(page.getByRole("row")).toHaveCount(5);
  await expect(page.getByRole("columnheader")).toHaveText(["Status", "Course", "Given by", "Due date"]);
  await expect(row("SalesCenta: Till")).toContainText("In progress");
  await expect(row("SalesCenta: Till")).toContainText("Your company");
  await expect(row("SalesCenta: Till")).toContainText("31 Dec");
  await expect(row("SalesCenta: Inventory")).toContainText("Finished");
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await expect(page.getByRole("main").getByRole("link", { name: /SalesCenta: Till.*In progress.*Your company.*31 Dec/ })).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });

  // It counts, searches and sorts like the other tables.
  await expect(page.getByText("4 total record(s)")).toBeVisible();
  await page.getByPlaceholder("Search courses").fill("till");
  await expect(page.getByText("1 total record(s)")).toBeVisible();
  await page.getByPlaceholder("Search courses").fill("");
  await page.getByRole("button", { name: "Course" }).click();
  await expect(page.getByRole("row").nth(1)).toContainText("SalesCenta: Inventory");
  await page.getByRole("link", { name: "Courses", exact: true }).click();

  const tops = async () =>
    Promise.all(names.map(async (name) => (await page.getByRole("heading", { level: 2, name, exact: true }).boundingBox())!.y));
  await expect(page.getByRole("listitem").getByRole("heading", { level: 2 })).toHaveCount(4);
  expect(new Set(await tops()).size).toBe(1);
  await page.setViewportSize({ width: 375, height: 800 });
  expect(new Set(await tops()).size).toBe(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("staff: courses open to them are found by category and started", async ({ page }) => {
  await signInAs(page, "employee");
  const offer = { slug: "food-hygiene", title: "Food hygiene", category: "Safety", summary: "Keeping food safe to eat.", colour: "green", picture, lessons: 6, first: { code: "H-01", title: "Wash your hands" } };
  const started = { slug: offer.slug, title: offer.title, colour: "green", picture, summary: offer.summary, status: "not_started", done: 0, total: 6, changed: 0, selfAssigned: true, dueOn: null, completedAt: null, hasCertificate: false, next: offer.first };
  const mine: object[] = [];
  const sent = await learnApi(page, {
    "GET /my": () => mine,
    "GET /my/open": () => (mine.length ? [] : [offer, { ...offer, slug: "refunds", title: "Handling a refund", category: "Sales" }]),
    "POST /my/food-hygiene": () => {
      mine.push(started);
      return started;
    },
    "GET /my/food-hygiene": { ...started, lessons: [{ ...offer.first, when: "Before you start", done: false, changed: false, picture }] },
  });
  await page.goto("/ess/learning");
  await settle(page);

  const open = page.getByRole("region", { name: "Courses you can take" });
  await expect(open.getByRole("listitem")).toHaveCount(2);
  await expect(page.getByText("No courses yet")).toHaveCount(0);
  // The category is right beside the title, level with it.
  const title = (await open.getByRole("heading", { name: "Courses you can take" }).boundingBox())!;
  const picker = (await open.getByRole("combobox", { name: "Category" }).boundingBox())!;
  expect(picker.x - (title.x + title.width)).toBeLessThan(24);
  expect(Math.abs(title.y + title.height / 2 - (picker.y + picker.height / 2))).toBeLessThan(3);
  // Two courses don't need a search box.
  await expect(open.getByRole("searchbox")).toHaveCount(0);
  await open.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option", { name: "Safety" }).click();
  await expect(open.getByRole("listitem")).toHaveCount(1);
  await expect(open.getByRole("listitem")).toContainText("Safety · 6 lessons");
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.setViewportSize({ width: 1440, height: 900 });
  await open.getByRole("button", { name: "Start Food hygiene" }).click();

  await expect(page).toHaveURL(/\/ess\/learning\/food-hygiene$/);
  await expect(page.getByRole("heading", { level: 1, name: "Food hygiene" })).toBeVisible();
  await expect(page.getByText("No due date")).toBeVisible();
  expect(sent.map((s) => s.request)).toEqual(["POST /my/food-hygiene"]);

  // Now it's one of theirs, and the log says who chose it.
  await page.getByRole("link", { name: "Back to My learning" }).click();
  const card = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: "Food hygiene" }) });
  await expect(card).toContainText("Due dateNone");
  await expect(open).toHaveCount(0);
  await page.getByRole("link", { name: "Training log" }).click();
  await expect(page.getByRole("row", { name: /Food hygiene/ })).toContainText("YouNone");
});

test("staff: with a lot of courses open to them, they can search", async ({ page }) => {
  await signInAs(page, "employee");
  const offers = Array.from({ length: 24 }, (_, i) => ({ slug: `course-${i}`, title: `Course number ${i}`, category: `Category ${i % 12}`, summary: i === 7 ? "Handling a refund." : "", colour: "teal", picture, lessons: 6, first: { code: "H-01", title: "First" } }));
  await learnApi(page, { "GET /my": [], "GET /my/open": offers });
  await page.goto("/ess/learning");
  await settle(page);

  const open = page.getByRole("region", { name: "Courses you can take" });
  await expect(open.getByRole("listitem")).toHaveCount(24);
  await open.getByRole("searchbox", { name: "Search courses you can take" }).fill("refund");
  await expect(open.getByRole("listitem")).toHaveCount(1);
  await expect(open.getByRole("listitem")).toContainText("Course number 7");
  await open.getByRole("searchbox").fill("nothing like this");
  await expect(open.getByText("No courses match.")).toBeVisible();
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("managers have My learning but not Learn", async ({ page }) => {
  await signInAs(page, "manager");
  await learnApi(page, { "GET /my": [] });
  await page.goto("/dashboard/learning");
  await expect(page).toHaveURL(/\/ess\/learning$/);
  await settle(page);
  await expect(page.getByText("No courses yet")).toBeVisible();
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  await expect(sidebar.getByRole("link", { name: "My learning" })).toHaveAttribute("aria-current", "page");
});

test("the completion report: everyone on every course, by course, and as a CSV", async ({ page }) => {
  await learnApi(page, {
    "GET /report": [
      ...people.map((p) => ({ ...p, course: { slug: SLUG, title: "SalesCenta: Sales" } })),
      { ...people[2], course: { slug: "salescenta-till", title: "SalesCenta: Till" } },
    ],
  });
  await page.goto("/dashboard/reports/learning/completion");
  await settle(page);

  await expect(page.getByRole("region", { name: "Finished" })).toContainText("25%");
  await expect(page.getByRole("region", { name: "Right first time" })).toContainText("Of 6 answers");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  expect((await download).suggestedFilename()).toMatch(/^course-completion-\d{4}-\d{2}-\d{2}\.csv$/);

  await page.getByRole("combobox", { name: "Course" }).click();
  await page.getByRole("option", { name: "SalesCenta: Till" }).click();
  await expect(page.getByRole("region", { name: "Finished" })).toContainText("0 of 1");
});
