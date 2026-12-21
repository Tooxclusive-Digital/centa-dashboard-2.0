import { COMPANY_SETTINGS, MODULE_SETTINGS } from "../src/features/app-shell/config/settings-nav";
import { REPORTS, REPORT_AREAS } from "../src/features/reports/config/catalog";
import { expect, settle, signInAs, test, type Persona } from "./support/app";

/*
 * The whole menu, clicked through: every rail item and every page in its
 * panel, as HR and as a manager (the dashboard without settings); every
 * settings page and tab; the old addresses; and the server turning away
 * anyone who isn't admin or HR from settings.
 *
 * Each page settles before the next click. Next.js 16.0.10 fetches a page
 * twice when it's opened before its prefetch is done, and a click before the
 * second answer arrives is lost (on main too, before this menu).
 */

test.use({ viewport: { width: 1440, height: 900 } });

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

/**
 * The rail, top to bottom: where each area opens, whether it has a panel,
 * and whether that panel ends in the area's settings. Learn is for the
 * people who run it; everyone's own courses are in My HR.
 */
const AREAS: { label: string; href: string; panel: boolean; settings?: false; hrOnly?: true }[] = [
  { label: "Home", href: "/dashboard", panel: true },
  { label: "People", href: "/dashboard/employees", panel: true },
  { label: "Time", href: "/dashboard/attendance", panel: true },
  { label: "Hiring", href: "/dashboard/recruitment/jobs", panel: true },
  { label: "Growth", href: "/dashboard/performance", panel: true },
  { label: "Learn", href: "/dashboard/learning", panel: false, hrOnly: true },
  { label: "Pay", href: "/dashboard/payroll/overview", panel: true },
  { label: "Docs", href: "/dashboard/documents", panel: false },
  { label: "Reports", href: "/dashboard/reports", panel: true, settings: false },
];

const PEOPLE: { persona: Persona; who: string }[] = [
  { persona: "hr", who: "HR" },
  { persona: "manager", who: "a manager" },
];

const ALL_TABS = MODULE_SETTINGS.flatMap((settings) => settings.tabs.map((tab) => tab.href));

function pathOf(location: string | undefined) {
  return new URL(location ?? "", "http://localhost").pathname;
}

for (const { persona, who } of PEOPLE) {
  test.describe(`as ${who}`, () => {
    test.beforeEach(async ({ page }) => {
      if (persona !== "hr") await signInAs(page, persona);
    });

    for (const area of AREAS.filter((area) => persona === "hr" || !area.hrOnly)) {
      test(`${area.label}: the rail link, then every page in its panel`, async ({ page }) => {
        const sidebar = page.getByRole("complementary", { name: "Main navigation" });
        const rail = sidebar.getByRole("list", { name: "Areas" });

        await page.goto(area.label === "Home" ? "/dashboard/reports" : "/dashboard");
        await settle(page);
        await rail.getByRole("link", { name: new RegExp(`${area.label}$`) }).click();
        await expect(page).toHaveURL(new RegExp(`${area.href}$`));
        await settle(page);

        if (!area.panel) {
          await expect(sidebar.getByRole("region")).toHaveCount(0);
          return;
        }
        const panel = sidebar.getByRole("region", { name: area.label });
        await expect(panel).toBeVisible();

        // Admins and HR get the area's settings at the foot; nobody else does.
        const hasFoot = persona === "hr" && area.settings !== false;
        const foot = panel.getByRole("link", { name: /settings$/ });
        await expect(foot).toHaveCount(hasFoot ? 1 : 0);

        const pages = await panel
          .getByRole("link")
          .evaluateAll((links) =>
            links.map((a) => a.getAttribute("href") ?? "").filter((href) => href && !href.includes("/settings")),
          );
        expect(pages.length).toBeGreaterThan(0);
        for (const href of pages) {
          await panel.locator(`a[href="${href}"]`).click();
          await expect(page).toHaveURL(new RegExp(`${href}(/[\\w-]+)?$`));
          await expect(panel.locator(`a[href="${href}"]`)).toHaveAttribute("aria-current", "page");
          await settle(page);
        }

        if (hasFoot) {
          await foot.click();
          await expect(page.getByText("Admins and HR only")).toBeVisible();
          await expect(foot).toHaveAttribute("aria-current", "page");
        }
      });
    }
  });
}

for (const settings of MODULE_SETTINGS) {
  test(`${settings.module} settings: every tab, in one frame`, async ({ page }) => {
    const tabs = page.getByRole("navigation", { name: `${settings.module} settings` });
    for (const tab of settings.tabs) {
      await page.goto(tab.href);
      await settle(page);
      await expect(page.getByRole("heading", { level: 1, name: `${settings.module} settings` })).toBeVisible();
      await expect(page.getByText("Admins and HR only")).toBeVisible();
      await expect(
        page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: settings.module }),
      ).toHaveAttribute("href", settings.moduleHref);
      await expect(tabs.getByRole("link")).toHaveCount(settings.tabs.length);
      await expect(tabs.getByRole("link", { name: tab.label, exact: true })).toHaveAttribute("aria-current", "page");
      if (tab.soon) await expect(page.getByText("Coming soon")).toBeVisible();
    }
  });
}

test("a settings page's own address opens its first tab", async ({ page }) => {
  for (const [from, to] of [
    ["/dashboard/org/settings", "/dashboard/org/settings/onboarding-templates"],
    ["/dashboard/culture/settings", "/dashboard/culture/settings/posts"],
    ["/dashboard/documents/settings", "/dashboard/documents/settings/folders"],
    ["/dashboard/recruitment/settings", "/dashboard/recruitment/settings/pipeline"],
    ["/dashboard/time/settings", "/dashboard/time/settings/attendance"],
    ["/dashboard/org/structure", "/dashboard/org/structure/departments"],
  ]) {
    // Next sends this redirect in the page, not as a 307, so follow it as a browser does.
    await page.goto(from);
    await expect(page, from).toHaveURL(new RegExp(`${to}$`));
  }
});

test("Settings: its panel lists the company's pages and each module's settings; its page, the modules", async ({ page }) => {
  await page.goto("/dashboard/settings");
  await settle(page);
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const panel = sidebar.getByRole("region", { name: "Settings" });
  await expect(panel).toBeVisible();
  await expect(sidebar.getByRole("list", { name: "Areas" }).getByRole("link", { name: "Settings" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  // On a wide screen the company's pages are only in the panel.
  await expect(page.getByRole("heading", { level: 2, name: "Company", exact: true })).toBeHidden();
  await expect(page.getByRole("heading", { level: 2, name: "Modules", exact: true })).toBeVisible();

  // Billing goes by its permission, which the recorded HR manager doesn't have.
  for (const setting of COMPANY_SETTINGS) {
    await expect(panel.locator(`a[href="${setting.href}"]`), setting.title).toHaveCount(setting.key === "billing" ? 0 : 1);
  }
  // The same pages the module panels link to, not copies: in this panel and as cards.
  for (const settings of MODULE_SETTINGS) {
    const href = settings.tabs[0].href;
    await expect(panel.locator(`a[href="${href}"]`, { hasText: settings.module })).toHaveCount(1);
    await expect(page.locator(`a[href="${href}"]`, { hasText: `${settings.module} settings` })).toBeVisible();
  }

  const roles = panel.getByRole("link", { name: "Roles & permissions" });
  await roles.click();
  await expect(page.getByRole("heading", { level: 1, name: "Roles & permissions" })).toBeVisible();
  await expect(roles).toHaveAttribute("aria-current", "page");
  await settle(page);
  const tabs = page.getByRole("navigation", { name: "Roles & permissions" });
  await expect(tabs.getByRole("link")).toHaveText(["Team & security", "Permissions"]);
  await expect(page.getByRole("link", { name: "Back to settings" })).toHaveCount(0);
  // Either tab keeps Roles & permissions marked in the panel.
  await tabs.getByRole("link", { name: "Permissions" }).click();
  await expect(page).toHaveURL(/\/dashboard\/settings\/permissions$/);
  await expect(roles).toHaveAttribute("aria-current", "page");
  await settle(page);
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(/\/dashboard\/settings$/);
  await settle(page);

  // A module's settings page is in that module's panel, not this one.
  await panel.locator(`a[href="${MODULE_SETTINGS[0].tabs[0].href}"]`).click();
  await expect(page.getByText("Admins and HR only")).toBeVisible();
  await expect(sidebar.getByRole("region", { name: "Settings" })).toHaveCount(0);
});

test("Reports: a panel with a search, All and a page per area", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  await page.goto("/dashboard/reports");
  await settle(page);
  const panel = sidebar.getByRole("region", { name: "Reports" });
  const all = panel.getByRole("link", { name: "All", exact: true });
  await expect(all).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { level: 1, name: "Reports" })).toBeVisible();

  // Each area's page lists its reports, with its link marked.
  const areas = REPORT_AREAS.filter((area) => REPORTS.some((report) => report.area === area.key));
  let opened = 0;
  for (const area of areas) {
    const link = panel.locator(`a[href="/dashboard/reports/${area.key}"]`);
    if (!(await link.count())) continue;
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/dashboard/reports/${area.key}$`));
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { level: 1, name: area.label })).toBeVisible();
    await settle(page);
    opened++;
  }
  expect(opened).toBeGreaterThan(0);

  // The panel's search narrows the list.
  const search = panel.getByRole("searchbox", { name: "Search reports" });
  await all.click();
  await search.fill("zzzz-no-such-report");
  await expect(page.getByText("No reports match")).toBeVisible();
  await search.fill("");
  await expect(page.getByText("No reports match")).toHaveCount(0);

  // From a report, it opens All to search, and the report's area is marked.
  const report = page.locator('main a[href^="/dashboard/reports/"]').first();
  const href = (await report.getAttribute("href")) ?? "";
  await report.click();
  await expect(page).toHaveURL(new RegExp(`${href}$`));
  const area = href.split("/")[3];
  await expect(panel.locator(`a[href="/dashboard/reports/${area}"]`)).toHaveAttribute("aria-current", "page");
  await search.fill("a");
  await expect(page).toHaveURL(/\/dashboard\/reports$/);
  await search.fill("");
});

test("search finds pages by their new names, and every settings tab", async ({ page }) => {
  await page.goto("/dashboard");
  await settle(page, 800);
  await page.keyboard.press("ControlOrMeta+k");
  const dialog = page.getByRole("dialog");
  const input = dialog.locator("input");
  await expect(input).toBeVisible();

  const names = ["Structure", "Job roles", "Teams", "Docs", "Learn", "Company profile", "Roles & permissions"];
  for (const name of names) {
    await input.fill(name);
    await expect(dialog.getByRole("option", { name }).first(), name).toBeVisible();
  }
  for (const settings of MODULE_SETTINGS) {
    for (const tab of settings.tabs) {
      await input.fill(`${settings.module} ${tab.label}`);
      await expect(dialog.getByRole("option", { name: tab.label }).first(), `${settings.module} › ${tab.label}`).toBeVisible();
    }
  }
});

test("old addresses land on the new ones", async ({ page }) => {
  const moved = [
    ["/dashboard/company", "/dashboard/org/structure/departments"],
    ["/dashboard/company/departments", "/dashboard/org/structure/departments"],
    ["/dashboard/company/offices", "/dashboard/org/structure/offices"],
    ["/dashboard/company/offices/new", "/dashboard/org/structure/offices/new"],
    ["/dashboard/company/offices/abc/edit", "/dashboard/org/structure/offices/abc/edit"],
    ["/dashboard/company/org-chart", "/dashboard/org/org-chart"],
    ["/dashboard/company/job-roles", "/dashboard/org/structure/job-roles"],
    ["/dashboard/employees/groups", "/dashboard/org/structure/teams"],
    ["/dashboard/employees/onboarding-templates", "/dashboard/org/settings/onboarding-templates"],
    ["/dashboard/employees/onboarding-templates/create", "/dashboard/org/settings/onboarding-templates/create"],
    ["/dashboard/employees/offboarding-process", "/dashboard/org/settings/offboarding-process"],
    // Adding someone and inviting them to onboard are one form now.
    ["/dashboard/employees/onboarding/new", "/dashboard/employees/invite"],
    ["/dashboard/employees/abc/edit", "/dashboard/employees/abc"],
    ["/dashboard/settings/asset-approvals", "/dashboard/org/settings/asset-approvals"],
    ["/dashboard/settings/announcements", "/dashboard/culture/settings/posts"],
    ["/dashboard/settings/expense-configuration", "/dashboard/payroll/settings/reimbursement-approvals"],
    // Learn has no settings: a course's rules are on the course.
    ["/dashboard/learning/settings", "/dashboard/learning"],
    ["/dashboard/learning/settings/certificates", "/dashboard/learning"],
    ["/dashboard/recruitment/pipelines", "/dashboard/recruitment/settings/pipeline"],
    ["/dashboard/recruitment/scorecards", "/dashboard/recruitment/settings/scorecards"],
    ["/dashboard/recruitment/email-templates", "/dashboard/recruitment/settings/email-templates"],
    ["/dashboard/recruitment/offer-templates", "/dashboard/recruitment/settings/offer-templates"],
    ["/dashboard/recruitment/offer-templates/create", "/dashboard/recruitment/settings/offer-templates/create"],
    ["/dashboard/attendance/settings", "/dashboard/time/settings/attendance"],
    ["/dashboard/attendance/settings/shift-management", "/dashboard/time/settings/shifts"],
    ["/dashboard/attendance/settings/shift-management/new", "/dashboard/time/settings/shifts/new"],
    ["/dashboard/leave/settings", "/dashboard/time/settings/leave"],
    ["/dashboard/leave/settings/types-policies", "/dashboard/time/settings/leave-types"],
    ["/dashboard/leave/settings/types-policies/policies/new", "/dashboard/time/settings/leave-types/policies/new"],
    // Reports picked an area with ?area=; each has its own page now.
    ["/dashboard/reports?area=payroll", "/dashboard/reports/payroll"],
    ["/dashboard/payroll/reports", "/dashboard/reports/payroll"],
    // Still where an earlier move sent them.
    ["/dashboard/leave/settings/holidays", "/dashboard/leave/holidays"],
  ];
  for (const [from, to] of moved) {
    const response = await page.request.get(from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(307);
    expect(pathOf(response.headers().location), from).toBe(to);
  }
});

test("a manager sees no settings, and the server turns settings addresses away", async ({ page }) => {
  await signInAs(page, "manager");
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });

  await page.goto("/dashboard/performance/goals");
  await settle(page);
  await expect(sidebar.getByRole("region", { name: "Growth" })).toBeVisible();
  await expect(sidebar.locator('a[href="/dashboard/settings"]')).toHaveCount(0);
  await expect(sidebar.getByRole("link", { name: /settings/i })).toHaveCount(0);
  await expect(sidebar.getByRole("list", { name: "Areas" }).getByRole("link", { name: "Learn" })).toHaveCount(0);

  for (const href of [...ALL_TABS, "/dashboard/settings", "/dashboard/settings/organization", "/dashboard/settings/permissions"]) {
    const response = await page.request.get(href, { maxRedirects: 0 });
    expect(response.status(), href).toBe(307);
    expect(pathOf(response.headers().location), href).toBe("/dashboard");
  }
  // Typed into the address bar: the dashboard, never the page.
  await page.goto("/dashboard/time/settings/leave");
  await expect(page).toHaveURL(/\/dashboard$/);

  // Nor are settings in the search.
  await settle(page, 800);
  await page.keyboard.press("ControlOrMeta+k");
  const dialog = page.getByRole("dialog");
  await dialog.locator("input").fill("Scorecards");
  await expect(dialog.getByRole("option", { name: "Scorecards" })).toHaveCount(0);
  await expect(dialog.getByText("Hiring settings")).toHaveCount(0);
});

test("an employee is turned away from settings by the server; their own profile still opens", async ({ page }) => {
  await signInAs(page, "employee");
  for (const href of ["/dashboard/settings", "/dashboard/time/settings/leave", "/dashboard/org/settings/asset-approvals"]) {
    const response = await page.request.get(href, { maxRedirects: 0 });
    expect(response.status(), href).toBe(307);
    expect(pathOf(response.headers().location), href).toBe("/dashboard");
  }
  const profile = await page.request.get("/dashboard/settings/profile", { maxRedirects: 0 });
  expect(profile.status()).toBe(200);
});

test("signed out, a settings address asks you to sign in first", async ({ page }) => {
  await page.context().clearCookies();
  const response = await page.request.get("/dashboard/settings/integrations", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  const location = new URL(response.headers().location ?? "", "http://localhost");
  expect(location.pathname).toBe("/login");
  expect(location.searchParams.get("callbackUrl")).toBe("/dashboard/settings/integrations");
});
