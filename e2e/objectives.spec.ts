import { expect, settle, test } from "./support/app";

/*
 * Objectives: company objectives, the team objectives under them, and
 * editing one's title, description and what it supports.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

const objective = (fields: Record<string, unknown>) => ({
  parentId: null,
  level: "company",
  description: null,
  progress: null,
  taskCount: 0,
  canEdit: true,
  ...fields,
});

const GROWTH = "00000000-0000-4000-8000-000000000201";
const MARGINS = "00000000-0000-4000-8000-000000000202";
const TEAM = "00000000-0000-4000-8000-000000000203";
// As long as real ones get.
const LONG = "Operational Discipline, Process Compliance & Sales Excellence across every store";

test("editing a team objective changes its title, description and what it supports", async ({ page }) => {
  await page.route("**/backend/api/performance-objectives**", (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: {
          cycleId: "c1",
          cycles: [{ id: "c1", name: "Q4 2026" }],
          canCreateCompany: true,
          canCreateTeam: true,
          objectives: [
            objective({ id: GROWTH, title: LONG }),
            objective({ id: MARGINS, title: "Better margins" }),
            objective({
              id: TEAM,
              level: "team",
              parentId: GROWTH,
              title: "Faster deliveries",
              description: "Lagos first",
              progress: 40,
              taskCount: 2,
            }),
          ],
        },
      },
    }),
  );
  const saved = page.waitForRequest(
    (request) => request.method() === "PATCH" && request.url().endsWith(`/api/performance-objectives/${TEAM}`),
  );
  await page.route(`**/backend/api/performance-objectives/${TEAM}`, (route) =>
    route.request().method() === "PATCH"
      ? route.fulfill({ json: { status: "success", data: { id: TEAM } } })
      : route.fallback(),
  );

  await page.goto("/dashboard/performance/objectives");
  await settle(page);
  await expect(page.getByRole("heading", { level: 1, name: "Objectives" })).toBeVisible();

  const row = page.getByRole("listitem").filter({ hasText: "Faster deliveries" });
  await row.getByRole("button", { name: "Row actions" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await settle(page);

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Edit team objective" })).toBeVisible();
  await expect(dialog.getByLabel("Title")).toHaveValue("Faster deliveries");
  await expect(dialog.getByLabel("Description (optional)")).toHaveValue("Lagos first");
  const supports = dialog.getByRole("combobox", { name: "Company objective it supports" });
  await expect(supports).toHaveText(LONG);
  // The long title is cut short inside the dialog, which doesn't scroll sideways.
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  const inside = await dialog.boundingBox();
  const field = await supports.boundingBox();
  expect(field!.x + field!.width).toBeLessThanOrEqual(inside!.x + inside!.width);

  await dialog.getByLabel("Title").fill("Deliveries within a day");
  await dialog.getByLabel("Description (optional)").fill("");
  await supports.click();
  await page.getByRole("option", { name: "Better margins" }).click();
  await dialog.getByRole("button", { name: "Save" }).click();

  expect((await saved).postDataJSON()).toEqual({
    title: "Deliveries within a day",
    description: "",
    parentId: MARGINS,
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // A new one starts empty, not with what was just edited.
  await page.getByRole("button", { name: "Company objective" }).click();
  await settle(page);
  await expect(dialog.getByRole("heading", { name: "New company objective" })).toBeVisible();
  await expect(dialog.getByLabel("Title")).toHaveValue("");
  await expect(dialog.getByRole("button", { name: "Add objective" })).toBeDisabled();
});
