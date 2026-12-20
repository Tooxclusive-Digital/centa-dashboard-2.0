import { expect, settle, test } from "./support/app";

/*
 * The dashboard's menu: a rail of areas (Home, People, Growth…) and, beside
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

test("with several modules, each one's settings open while you're on them", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const people = sidebar.getByRole("region", { name: "People" });

  await page.goto("/dashboard/company/departments");
  await settle(page);
  await expect(people.getByRole("link", { name: "Departments" })).toHaveAttribute("aria-current", "page");
  await expect(people.getByRole("link", { name: "Offices" })).toBeVisible();
  // Hiring's settings stay one link.
  await expect(people.getByRole("link", { name: "Hiring", exact: true })).toBeVisible();
  await expect(people.getByRole("link", { name: "Scorecards" })).toHaveCount(0);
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
  await sidebar.getByRole("link", { name: "People" }).click();
  await expect(sidebar.getByRole("region", { name: "People" })).toBeVisible();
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

test("Home is a link of its own; Approvals, My team and Culture sit in People", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const people = sidebar.getByRole("region", { name: "People" });
  const rail = sidebar.getByRole("list", { name: "Areas" });

  await page.goto("/dashboard/approvals");
  await settle(page);
  await expect(sidebar.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("href", "/dashboard");
  // People still opens on Employees, not on Approvals.
  await expect(rail.getByRole("link", { name: /People/ })).toHaveAttribute("aria-current", "true");
  await expect(rail.getByRole("link", { name: /People/ })).toHaveAttribute("href", "/dashboard/employees");
  await expect(people.getByRole("link", { name: /Approvals/ })).toHaveAttribute("aria-current", "page");
  // My team is only for people with reports; the recorded admin has none.
  await expect(people.getByRole("link", { name: "My team" })).toHaveCount(0);
  await expect(people.getByRole("link", { name: "Feed", exact: true })).toBeVisible();
  await expect(rail.getByRole("link", { name: /^(Team|Culture)$/ })).toHaveCount(0);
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
