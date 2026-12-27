import { expect, settle, test } from "./support/app";

/*
 * The dashboard's menu: a rail of areas (Home, People, Performance…) and,
 * beside it, the pages of the area you're in. Panels hold pages only; each
 * area's settings are one page with tabs, linked at the foot of its panel.
 */

test.use({ viewport: { width: 1440, height: 900 } });

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

test("the panel lists the area's pages, and its settings at the foot", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const rail = sidebar.getByRole("list", { name: "Areas" });
  const growth = sidebar.getByRole("region", { name: "Growth" });

  await page.goto("/dashboard/performance/goals");
  await settle(page);
  await expect(rail.getByRole("link", { name: "Growth", exact: true })).toHaveAttribute("aria-current", "true");
  await expect(growth.getByRole("link", { name: "Tasks" })).toHaveAttribute("aria-current", "page");
  // Growth (performance) keeps its pages as they were.
  for (const name of ["Overview", "Objectives", "KPIs", "1-on-1s", "360° feedback", "Appraisals", "Calibration"]) {
    await expect(growth.getByRole("link", { name, exact: true })).toBeVisible();
  }
  // No settings in the list: one link at the foot.
  await expect(growth.getByRole("link", { name: /settings/i })).toHaveCount(1);
  await expect(growth.getByRole("link", { name: "Growth settings" })).toHaveAttribute(
    "href",
    "/dashboard/performance/settings",
  );

  await page.goto("/dashboard/performance/settings/feedback");
  await settle(page);
  await expect(growth.getByRole("link", { name: "Growth settings" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { level: 1, name: "Growth settings" })).toBeVisible();
  await expect(page.getByText("Admins and HR only")).toBeVisible();
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(crumbs.getByRole("link", { name: "Growth" })).toHaveAttribute("href", "/dashboard/performance");
  const tabs = page.getByRole("navigation", { name: "Growth settings" });
  await expect(tabs.getByRole("link", { name: "Feedback" })).toHaveAttribute("aria-current", "page");
  await expect(tabs.getByRole("link")).toHaveText([
    "General",
    "Values & competencies",
    "Expected levels",
    "Templates",
    "Task policies",
    "Feedback",
  ]);
});

test("Time keeps its pages under Attendance and Leave; its settings are tabs", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const time = sidebar.getByRole("region", { name: "Time" });

  await page.goto("/dashboard/time/settings/leave");
  await settle(page);
  await expect(time.getByRole("list", { name: "Attendance", exact: true }).getByRole("link")).toHaveText([
    "Timesheet",
    "Rota",
  ]);
  await expect(time.getByRole("list", { name: "Leave", exact: true }).getByRole("link")).toHaveText([
    "Leave management",
    "Calendar",
    "Holidays",
    "Blocked days",
    "Reserved days",
  ]);
  await expect(time.getByRole("link", { name: "Time settings" })).toHaveAttribute("aria-current", "page");
  await expect(time.getByRole("link", { name: "Shift management" })).toHaveCount(0);

  const tabs = page.getByRole("navigation", { name: "Time settings" });
  await expect(tabs.getByRole("link")).toHaveText(["Attendance", "Shifts", "Leave", "Leave types & policies"]);
  await expect(tabs.getByRole("link", { name: "Leave", exact: true })).toHaveAttribute("aria-current", "page");
});

test("Home holds the dashboard, Approvals and Culture, with Culture's settings at the foot", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const home = sidebar.getByRole("region", { name: "Home" });

  await page.goto("/dashboard/announcement");
  await settle(page);
  await expect(home.getByRole("link", { name: "Dashboard", exact: true })).toBeVisible();
  await expect(home.getByRole("link", { name: /Approvals/ })).toBeVisible();
  // My team is only for people with reports; the recorded admin has none.
  await expect(home.getByRole("link", { name: "My team" })).toHaveCount(0);
  const culture = home.getByRole("list", { name: "Culture", exact: true });
  await expect(culture.getByRole("link")).toHaveText(["Feed", "Shoutouts", "Celebrations", "Reported messages"]);
  await expect(culture.getByRole("link", { name: "Feed" })).toHaveAttribute("aria-current", "page");
  await expect(home.getByRole("link", { name: "Culture settings" })).toHaveAttribute(
    "href",
    "/dashboard/culture/settings/posts",
  );
});

test("People holds the people pages, Structure as tabs and Assets", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const rail = sidebar.getByRole("list", { name: "Areas" });
  const people = sidebar.getByRole("region", { name: "People" });

  await page.goto("/dashboard/org/structure/departments");
  await settle(page);
  await expect(rail.getByRole("link", { name: /People$/ })).toHaveAttribute("aria-current", "true");
  for (const name of ["Employees", "Onboarding", "Offboarding", "Org chart"]) {
    await expect(people.getByRole("link", { name, exact: true })).toBeVisible();
  }
  await expect(people.getByRole("link", { name: "Structure" })).toHaveAttribute("aria-current", "page");
  await expect(people.getByRole("list", { name: "Assets", exact: true }).getByRole("link")).toHaveText([
    "Assets management",
    "Requests",
    "Health",
  ]);
  await expect(people.getByRole("link", { name: "People settings" })).toHaveAttribute(
    "href",
    "/dashboard/org/settings/onboarding-templates",
  );

  // Structure: one page, a tab each, with the tab's buttons on the tabs' row.
  await expect(page.getByRole("heading", { level: 1, name: "Structure" })).toBeVisible();
  const tabs = page.getByRole("navigation", { name: "Structure" });
  await expect(tabs.getByRole("link")).toHaveText(["Departments", "Teams", "Offices", "Job roles"]);
  await expect(tabs.getByRole("link", { name: "Departments" })).toHaveAttribute("aria-current", "page");
  const tabButtons = page.locator('nav[aria-label="Structure"] + div');
  await expect(tabButtons.getByRole("button", { name: "Import" })).toBeVisible();
  await expect(tabButtons.getByRole("button", { name: "Add Department" })).toBeVisible();

  await tabs.getByRole("link", { name: "Job roles" }).click();
  await expect(page).toHaveURL(/\/dashboard\/org\/structure\/job-roles$/);
  await expect(people.getByRole("link", { name: "Structure" })).toHaveAttribute("aria-current", "page");
});

test("Docs and Learn are plain links, with no panel", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const rail = sidebar.getByRole("list", { name: "Areas" });

  await page.goto("/dashboard");
  await settle(page);
  await rail.getByRole("link", { name: "Docs" }).click();
  await expect(page).toHaveURL(/\/dashboard\/documents$/);
  await expect(rail.getByRole("link", { name: "Docs" })).toHaveAttribute("aria-current", "page");
  await expect(sidebar.getByRole("region")).toHaveCount(0);

  await rail.getByRole("link", { name: "Learn" }).click();
  await expect(page).toHaveURL(/\/dashboard\/learning$/);
  await expect(page.getByRole("heading", { level: 1, name: "Learn" })).toBeVisible();
  await expect(page.getByPlaceholder("Search courses")).toBeVisible();
  await expect(sidebar.getByRole("region")).toHaveCount(0);
});

test("the rail: your areas, the company's in groups, Reports, then Settings", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const rail = sidebar.getByRole("list", { name: "Areas" });

  await page.goto("/dashboard/approvals");
  await settle(page);
  await expect(rail.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("href", "/dashboard");
  await expect(rail.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("aria-current", "true");

  // Each link's label is its last line, after any count.
  const labels = (await rail.getByRole("link").allInnerTexts()).map((text) => text.trim().split("\n").at(-1)?.trim() ?? "");
  expect(labels[0]).toBe("Home");
  const company = ["People", "Time", "Hiring", "Growth", "Learn", "Pay", "Docs", "Reports", "Settings"];
  expect(labels.filter((label) => company.includes(label))).toEqual(company);
  // Settings (admins and HR) comes right after Reports, last in the list.
  expect(labels.at(-1)).toBe("Settings");
  for (const gone of ["Company", "Performance", "Talent", "Learning", "Messages", "Approvals", "Culture"]) {
    expect(labels).not.toContain(gone);
  }
  // A line between the groups: Home, My HR | People, Time | Hiring, Growth, Learn | Pay | Docs, Reports, Settings.
  await expect(rail.locator('li[aria-hidden="true"]')).toHaveCount(4);
  const starts = await rail
    .locator(':scope > li[aria-hidden="true"] + li')
    .evaluateAll((items) => items.map((li) => li.textContent?.trim().split("\n").at(-1)?.trim() ?? ""));
  expect(starts.map((text) => text.replace(/^\d+\+?\s*/, ""))).toEqual(["People", "Hiring", "Pay", "Docs"]);
  await expect(sidebar.locator('a[href="/dashboard/settings"]')).toHaveCount(1);
  await expect(rail.locator('a[href="/dashboard/settings"]')).toHaveCount(1);

  // Messages is in the top bar, in place of the feed shortcut.
  const topBar = page.locator("header").first();
  await expect(topBar.getByRole("link", { name: "Messages" })).toHaveAttribute("href", "/dashboard/messages");
  await expect(topBar.getByRole("link", { name: "Feed" })).toHaveCount(0);
});

test("the panel can be hidden for a wider page, and comes back", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });

  await page.goto("/dashboard/performance/goals");
  await settle(page);
  await sidebar.getByRole("button", { name: "Hide menu" }).click();
  await expect(sidebar.getByRole("region")).toHaveCount(0);
  await expect(sidebar.getByRole("button", { name: "Show menu" })).toBeFocused();

  // Remembered on the next page.
  await page.reload();
  await settle(page);
  await expect(sidebar.getByRole("region")).toHaveCount(0);

  await sidebar.getByRole("button", { name: "Show menu" }).click();
  await expect(sidebar.getByRole("region", { name: "Growth" })).toBeVisible();
  await expect(sidebar.getByRole("button", { name: "Hide menu" })).toBeFocused();
});

test("picking another area shows its pages at once", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });

  await page.goto("/dashboard/performance/goals");
  await settle(page);
  await sidebar.getByRole("list", { name: "Areas" }).getByRole("link", { name: /People$/ }).click();
  await expect(sidebar.getByRole("region", { name: "People" })).toBeVisible();
  await expect(sidebar.getByRole("region", { name: "Growth" })).toHaveCount(0);
});

test("a page with no panel never keeps the last area's", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const areas = sidebar.getByRole("list", { name: "Areas" });
  const docs = areas.getByRole("link", { name: "Docs" });

  await page.goto("/dashboard/documents");
  await settle(page);
  await expect(sidebar.getByRole("region")).toHaveCount(0);

  // Away to an area with a panel, then back to Docs.
  await areas.getByRole("link", { name: /People$/ }).click();
  await expect(page).toHaveURL(/\/dashboard\/employees$/);
  await expect(sidebar.getByRole("region", { name: "People" })).toBeVisible();
  await docs.click();
  await expect(page).toHaveURL(/\/dashboard\/documents$/);
  await expect(sidebar.getByRole("region")).toHaveCount(0);
  await expect(docs).toHaveAttribute("aria-current", "page");

  // The same by the browser's own buttons.
  await page.goBack();
  await expect(sidebar.getByRole("region", { name: "People" })).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/\/dashboard\/documents$/);
  await expect(sidebar.getByRole("region")).toHaveCount(0);
});

test("a setup checklist keeps its area, with no page marked, and isn't in the menu", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const pay = sidebar.getByRole("region", { name: "Pay" });

  // Opened from "Finish setting up Centa" on the dashboard.
  await page.goto("/dashboard/payroll/checklist");
  await settle(page);
  await expect(pay).toBeVisible();
  await expect(pay.locator('[aria-current="page"]')).toHaveCount(0);
  await expect(sidebar.getByRole("link", { name: "Setup checklist" })).toHaveCount(0);
});

test("asset approvals are a tab of People settings, and the old address still lands there", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const people = sidebar.getByRole("region", { name: "People" });

  await page.goto("/dashboard/assets/settings");
  await expect(page).toHaveURL(/\/dashboard\/org\/settings\/asset-approvals$/);
  await settle(page);
  await expect(page.getByRole("heading", { level: 1, name: "People settings" })).toBeVisible();
  const tabs = page.getByRole("navigation", { name: "People settings" });
  await expect(tabs.getByRole("link", { name: "Asset approvals" })).toHaveAttribute("aria-current", "page");
  await expect(people.getByRole("link", { name: "People settings" })).toHaveAttribute("aria-current", "page");

  await page.goto("/dashboard/assets/requests");
  await settle(page);
  await expect(people.getByRole("link", { name: "Requests" })).toHaveAttribute("aria-current", "page");
  await expect(people.getByRole("link", { name: /settings/i })).toHaveCount(1);
});
