import { expect, settle, test } from "./support/app";

/*
 * KPIs: tasks measured against a target figure. The KPIs page lists them
 * with the figure so far and whether each is on track, and a check-in on a
 * measured task logs a figure rather than a percentage.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

const TASK_ID = "00000000-0000-4000-8000-000000000101";
const sales = {
  unit: "currency",
  start: 0,
  target: 10_000_000,
  direction: "increase",
  actual: 8_000_000,
  achievement: 80,
  status: "on_track",
};

test("the KPIs page shows each figure against its target, filtered by status", async ({ page }) => {
  const row = (id: string, title: string, kpi: object, employee: string) => ({
    id,
    title,
    dueDate: "2026-12-31",
    status: "active",
    progress: 0,
    kpi,
    objectiveTitle: null,
    employeeId: `${id}-e`,
    employee,
    avatarUrl: null,
    jobRoleName: "Sales lead",
  });
  await page.route("**/backend/api/performance-goals/kpis**", (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: {
          cycleId: "c1",
          cycles: [{ id: "c1", name: "Q4 2026", startDate: "2026-10-01", endDate: "2026-12-31" }],
          tasks: [
            row(TASK_ID, "Q4 sales", sales, "Chidi Nwosu"),
            row("t2", "Cost per hire", {
              unit: "currency",
              start: 300_000,
              target: 200_000,
              direction: "decrease",
              actual: 290_000,
              achievement: 10,
              status: "off_track",
            }, "Sani Yusuf"),
          ],
        },
      },
    }),
  );

  await page.goto("/dashboard/performance/kpis");
  await settle(page);

  await expect(page.getByRole("heading", { name: "KPIs" })).toBeVisible();
  // The table; the phone list is there too, hidden.
  const rows = page.getByRole("row");
  await expect(rows.filter({ hasText: "Q4 sales" })).toContainText("₦8M of ₦10M");

  await page.getByRole("button", { name: /Off track/ }).click();
  await expect(rows.filter({ hasText: "Cost per hire" })).toContainText("Off track");
  await expect(rows.filter({ hasText: "Q4 sales" })).toHaveCount(0);
});

test("a check-in on a measured task logs the figure so far", async ({ page }) => {
  await page.route(`**/backend/api/performance-goals/${TASK_ID}`, (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: {
          id: TASK_ID,
          title: "Q4 sales",
          description: null,
          startDate: "2026-10-01",
          dueDate: "2026-12-31",
          cycleId: "c1",
          cycleName: "Q4 2026",
          weight: 0,
          status: "active",
          isRecurring: false,
          avatarUrl: null,
          employee: "Chidi Nwosu",
          employeeId: "e1",
          departmentName: null,
          office: null,
          manager: null,
          progress: 80,
          kpi: sales,
          team: null,
          updates: [],
          comments: [],
          attachments: [],
        },
      },
    }),
  );
  const sent = page.waitForRequest(
    (request) => request.method() === "POST" && request.url().endsWith(`/performance-goals/${TASK_ID}/progress`),
  );
  await page.route(`**/backend/api/performance-goals/${TASK_ID}/progress`, (route) =>
    route.fulfill({ json: { status: "success", data: { id: "u1" } } }),
  );

  await page.goto(`/dashboard/performance/goals/${TASK_ID}`);
  await settle(page);
  await expect(page.getByText("80% of the ₦10,000,000 target")).toBeVisible();

  await page.getByRole("button", { name: "Log figure" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/Figure so far/).fill("9500000");
  await expect(dialog.getByText("95% of the way to target")).toBeVisible();
  await dialog.getByRole("button", { name: "Log figure" }).click();

  expect((await sent).postDataJSON()).toEqual({ value: 9_500_000 });
});
