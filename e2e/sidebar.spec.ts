import { expect, settle, test } from "./support/app";

/*
 * The dashboard's menu: a rail of areas (Home, Org, Growth…) and, beside
 * it, the pages of the area you're in, with the area's settings at the end.
 */

test.use({ viewport: { width: 1440, height: 900 } });

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

test("the panel lists the area's pages, and one module's settings as they are", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const growth = sidebar.getByRole("region", { name: "Growth" });

  await page.goto("/dashboard/performance/goals");
  await settle(page);
  await expect(sidebar.getByRole("link", { name: "Growth" })).toHaveAttribute("aria-current", "true");
  await expect(growth.getByRole("link", { name: "Tasks" })).toHaveAttribute("aria-current", "page");
  await expect(growth.getByRole("link", { name: "Feedback settings" })).toBeVisible();

  await page.goto("/dashboard/performance/settings/feedback");
  await settle(page);
  await expect(growth.getByRole("link", { name: "Feedback settings" })).toHaveAttribute("aria-current", "page");
});

test("with several modules, each one's settings stay with it and open while you're on them", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const time = sidebar.getByRole("region", { name: "Time" });
  const leave = time.getByRole("list", { name: "Leave", exact: true });
  const attendance = time.getByRole("list", { name: "Attendance", exact: true });

  await page.goto("/dashboard/leave/settings");
  await settle(page);
  // Leave's settings, open under Leave's pages.
  const leaveSettings = leave.getByRole("list", { name: "Leave settings" });
  await expect(leaveSettings.getByRole("link", { name: "Leave settings" })).toHaveAttribute("aria-current", "page");
  await expect(leaveSettings.getByRole("link", { name: "Leave types & policies" })).toBeVisible();
  // Attendance's stay one Settings row under Attendance's pages.
  await expect(attendance.getByRole("link", { name: "Settings", exact: true })).toBeVisible();
  await expect(time.getByRole("link", { name: "Shift management" })).toHaveCount(0);
});

test("Org holds the staff and Culture, each with its own settings; Hiring has its own area", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const rail = sidebar.getByRole("list", { name: "Areas" });
  const org = sidebar.getByRole("region", { name: "Org" });
  const staff = org.getByRole("list", { name: "Staff", exact: true });
  const culture = org.getByRole("list", { name: "Culture", exact: true });

  await page.goto("/dashboard/company/departments");
  await settle(page);
  const staffSettings = staff.getByRole("list", { name: "Staff settings" });
  await expect(staffSettings.getByRole("link", { name: "Departments" })).toHaveAttribute("aria-current", "page");
  await expect(staffSettings.getByRole("link", { name: "Offices" })).toBeVisible();
  await expect(culture.getByRole("link", { name: "Feed", exact: true })).toBeVisible();
  // Culture's settings stay closed under Culture until you're on one.
  await expect(culture.getByRole("link", { name: "Settings", exact: true })).toBeVisible();
  await expect(org.getByRole("link", { name: "Feed and values" })).toHaveCount(0);

  await expect(org.getByRole("link", { name: "Jobs" })).toHaveCount(0);
  await expect(rail.getByRole("link", { name: "Hiring" })).toHaveAttribute("href", "/dashboard/recruitment/jobs");
  await expect(rail.getByRole("link", { name: /Culture|People/ })).toHaveCount(0);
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
  await sidebar.getByRole("list", { name: "Areas" }).getByRole("link", { name: /Org$/ }).click();
  await expect(sidebar.getByRole("region", { name: "Org" })).toBeVisible();
  await expect(sidebar.getByRole("region", { name: "Growth" })).toHaveCount(0);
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

test("Org holds Approvals and opens on Employees; Messages is in the top bar", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const rail = sidebar.getByRole("list", { name: "Areas" });
  const org = sidebar.getByRole("region", { name: "Org" });

  await page.goto("/dashboard/approvals");
  await settle(page);
  await expect(rail.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("href", "/dashboard");
  await expect(rail.getByRole("link", { name: /Org$/ })).toHaveAttribute("aria-current", "true");
  await expect(rail.getByRole("link", { name: /Org$/ })).toHaveAttribute("href", "/dashboard/employees");
  await expect(org.getByRole("link", { name: /Approvals/ })).toHaveAttribute("aria-current", "page");
  await expect(org.getByRole("link", { name: "Employees" })).toBeVisible();
  // My team is only for people with reports; the recorded admin has none.
  await expect(org.getByRole("link", { name: "My team" })).toHaveCount(0);

  // Home and your own HR, then the company's areas, then Reports. Each
  // link's label is its last line, after any count.
  const labels = (await rail.getByRole("link").allInnerTexts()).map((text) => text.trim().split("\n").at(-1)?.trim() ?? "");
  expect(labels[0]).toBe("Home");
  const company = ["Org", "Hiring", "Time", "Pay", "Growth", "Company", "Reports"];
  expect(labels.filter((label) => company.includes(label))).toEqual(company);
  expect(labels).not.toContain("Messages");
  expect(labels).not.toContain("Approvals");
  // A line between your own areas and the company's, and before Reports.
  await expect(rail.locator('li[aria-hidden="true"]')).toHaveCount(2);
  // Settings sits at the foot of the rail, outside the list.
  await expect(sidebar.locator('a[href="/dashboard/settings"]')).toHaveCount(1);
  await expect(rail.locator('a[href="/dashboard/settings"]')).toHaveCount(0);

  // Messages is in the top bar, in place of the feed shortcut.
  const topBar = page.locator("header").first();
  await expect(topBar.getByRole("link", { name: "Messages" })).toHaveAttribute("href", "/dashboard/messages");
  await expect(topBar.getByRole("link", { name: "Feed" })).toHaveCount(0);
});

test("asset approvals live in Settings, and the old address still lands there", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });

  await page.goto("/dashboard/assets/settings");
  await expect(page).toHaveURL(/\/dashboard\/settings\/asset-approvals$/);
  await settle(page);
  await expect(page.getByRole("heading", { name: "Asset approvals" })).toBeVisible();

  await page.goto("/dashboard/assets/requests");
  await settle(page);
  const company = sidebar.getByRole("region", { name: "Company" });
  await expect(company.getByRole("link", { name: "Requests" })).toHaveAttribute("aria-current", "page");
  await expect(company.getByRole("link", { name: /settings/i })).toHaveCount(0);
});
