import { expect, settle, test } from "./support/app";

/*
 * A module's Settings and Reports stay closed in the sidebar until they're
 * needed: opened by hand, or while you're on one of their pages.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

test("settings stay tucked away until opened, or while you're on one", async ({ page }) => {
  const sidebar = page.getByRole("complementary", { name: "Main navigation" });
  const settings = sidebar.getByRole("button", { name: "Settings" });

  await page.goto("/dashboard/performance/goals");
  await settle(page);
  await expect(settings).toHaveAttribute("aria-expanded", "false");
  await expect(sidebar.getByRole("link", { name: "General settings" })).toHaveCount(0);

  await settings.click();
  await expect(sidebar.getByRole("link", { name: "General settings" })).toBeVisible();

  await page.goto("/dashboard/performance/settings/feedback");
  await settle(page);
  await expect(settings).toHaveAttribute("aria-expanded", "true");
  await expect(sidebar.getByRole("link", { name: "Feedback settings" })).toHaveAttribute("aria-current", "page");
});
