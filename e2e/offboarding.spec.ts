import recorded from "./fixtures/api.json";
import { expect, settle, test } from "./support/app";

/*
 * Offboarding. Rows in the list used to open the employee's profile, so
 * there was nowhere to work through someone's tasks. Each offboarding now
 * has its own page.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

test("a row opens that person's offboarding, where tasks can be ticked", async ({ page }) => {
  // Like the real server, remember a tick, so the reload after saving
  // shows it rather than the recorded, unticked list.
  const ticked = new Set<string>();
  await page.route(/\/backend\/api\/offboarding\/checklist\/[0-9a-f-]{36}$/, async (route) => {
    const taskId = new URL(route.request().url()).pathname.split("/").pop()!;
    if ((route.request().postDataJSON() as { completed?: boolean })?.completed) ticked.add(taskId);
    await route.fulfill({ json: { status: "success", data: {} } });
  });
  await page.route(/\/backend\/api\/offboarding\/[0-9a-f-]{36}$/, async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/backend/, "");
    type Detail = { body: { status: string; data: { checklist: { id: string; completed: boolean }[] } } };
    const hit = (recorded.api as unknown as Record<string, Detail | undefined>)[`GET ${path}`];
    if (route.request().method() !== "GET" || !hit) return route.fallback();
    const data = hit.body.data;
    await route.fulfill({
      json: {
        ...hit.body,
        data: { ...data, checklist: data.checklist.map((t) => ({ ...t, completed: t.completed || ticked.has(t.id) })) },
      },
    });
  });

  await page.goto("/dashboard/employees/offboarding");
  const row = page.locator("tbody tr").filter({ hasText: "Ngozi Eze" });
  await expect(row).toBeVisible();
  await row.locator("td").first().click();

  await expect(page).toHaveURL(/\/dashboard\/employees\/offboarding\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name: "Ngozi Eze" })).toBeVisible();
  await settle(page);

  const tasks = page.locator("li [role=checkbox]");
  await expect(tasks.first()).toBeVisible();
  const saved = page.waitForRequest(
    (request) =>
      request.method() === "PATCH" && /\/backend\/api\/offboarding\/checklist\/[0-9a-f-]{36}$/.test(request.url()),
  );
  await tasks.first().click();
  expect((await saved).postDataJSON()).toEqual({ completed: true });
  // Shown at once, before the server answers.
  await expect(tasks.first()).toHaveAttribute("data-state", "checked");
});
