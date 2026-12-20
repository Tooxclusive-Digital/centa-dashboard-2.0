import recorded from "./fixtures/api.json";
import { expect, overlayState, settle, test } from "./support/app";

/*
 * Dialogs and sheets (src/shared/ui/overlay). These pin down what broke in
 * production: dialogs opened from a table row froze the page, and focus
 * fought between the row menu and the dialog.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

test("a dialog is modal, keeps focus, and works with a select inside", async ({ page }) => {
  await page.goto("/dashboard/settings/access-control");
  const invite = page.getByRole("button", { name: /invite user/i }).first();
  await invite.click();
  await settle(page);

  let s = await overlayState(page);
  expect(s).toMatchObject({ count: 1, role: "dialog", modal: "true", title: "Invite user", pageInert: true, scrollLocked: true, focusInside: true });

  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Tab");
    expect((await overlayState(page)).focusInside, `Tab ${i + 1} left the dialog`).toBe(true);
  }

  // A select inside: Escape closes the select first, not the dialog.
  const roleSelect = page.locator("[data-overlay-panel] [role=combobox]").last();
  await roleSelect.click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  expect(await overlayState(page)).toMatchObject({ count: 1, state: "open" });

  // Picking an option keeps the dialog open.
  await roleSelect.click();
  const option = page.getByRole("option").last();
  const label = (await option.textContent())?.trim() ?? "";
  await option.click();
  await expect(roleSelect).toContainText(label);
  expect((await overlayState(page)).count).toBe(1);

  // Escape closes it, with an exit animation, and gives the page back.
  await page.keyboard.press("Escape");
  expect((await overlayState(page)).state).toBe("closed");
  await expect.poll(async () => (await overlayState(page)).count).toBe(0);
  s = await overlayState(page);
  expect(s).toMatchObject({ pageInert: false, scrollLocked: false });
  await expect(invite).toBeFocused();

  // The backdrop and the × close it too.
  await invite.click();
  await settle(page);
  await page.mouse.click(8, 8);
  await expect.poll(async () => (await overlayState(page)).count).toBe(0);
  await invite.click();
  await settle(page);
  await page.locator('[data-overlay-panel] button[aria-label="Close"]').click();
  await expect.poll(async () => (await overlayState(page)).count).toBe(0);
});

test("dialogs from a table row open, take input and give focus back", async ({ page }) => {
  await page.goto("/dashboard/employees/groups");
  await expect(page.locator("tbody tr").first()).toBeVisible();

  // The row menu opens its dialogs directly: no hidden trigger buttons.
  await expect(page.locator("[data-row-actions] [hidden] button")).toHaveCount(0);

  // Clicking a row opens its first action. This froze the tab before.
  await page.locator("tbody tr").first().locator("td").nth(1).click();
  await settle(page);
  expect(await overlayState(page)).toMatchObject({ count: 1, title: "Edit Team" });

  const name = page.locator('[data-overlay-panel] input[name="name"]');
  await name.fill("Ops Crew Renamed");
  await expect(name).toHaveValue("Ops Crew Renamed");

  // The people picker (a popover) works inside the dialog.
  const chips = page.locator('[data-overlay-panel] button[aria-label^="Remove "]');
  const before = await chips.count();
  await page.locator('[data-overlay-panel] button[aria-haspopup="dialog"]').first().click();
  const people = page.locator("[data-radix-popper-content-wrapper] [cmdk-item]");
  await expect(people.first()).toBeVisible();
  await people.first().click();
  await expect(chips).not.toHaveCount(before);
  await page.locator("[data-radix-popper-content-wrapper]").getByRole("button", { name: "Done" }).click();
  // The picker closes; the dialog stays.
  await expect(page.locator("[data-radix-popper-content-wrapper]")).toHaveCount(0);
  expect((await overlayState(page)).count).toBe(1);

  await page.keyboard.press("Escape");
  await expect.poll(async () => (await overlayState(page)).count).toBe(0);

  // The delete confirm from the ⋯ menu: focus on Cancel, the backdrop
  // doesn't dismiss it, and focus returns to ⋯.
  const menu = page.locator("tbody tr").first().locator("[data-row-actions] button").first();
  await menu.click();
  await page.getByRole("menuitem", { name: /delete/i }).click();
  await settle(page);
  expect(await overlayState(page)).toMatchObject({ count: 1, role: "alertdialog", focused: "Cancel" });
  await page.mouse.click(8, 8);
  await page.waitForTimeout(300);
  expect((await overlayState(page)).count).toBe(1);
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await overlayState(page)).count).toBe(0);
  await expect(menu).toBeFocused();
});

test("a confirm opened from a data table row closes with Escape", async ({ page }) => {
  // The data table stops key events in its actions cell, and this confirm
  // opens from a plain onSelect. Escape used to be swallowed, and focus
  // was lost when it closed.
  await page.goto("/dashboard/payroll/settings/pay-groups");
  const menu = page.locator("tbody tr").first().locator("[data-row-actions] button").first();
  await menu.click();
  await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await settle(page);
  expect(await overlayState(page)).toMatchObject({ count: 1, role: "alertdialog", focused: "Cancel" });
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await overlayState(page)).count).toBe(0);
  await expect(menu).toBeFocused();
});

test("search opens where its own styles put it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/settings/access-control");
  await settle(page, 800);
  await page.keyboard.press("ControlOrMeta+k");
  await settle(page);
  const s = await overlayState(page);
  expect(s.count).toBe(1);
  expect(Math.abs((s.rect?.top ?? 0) - 900 * 0.18)).toBeLessThan(12);
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await overlayState(page)).count).toBe(0);
});

test("a side sheet floats in from the edge and closes from the backdrop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard/payroll/settings/pay-groups");
  await page.getByRole("button", { name: /add pay group/i }).first().click();
  await settle(page);
  const s = await overlayState(page);
  expect(s.count).toBe(1);
  expect(s.rect).toMatchObject({ top: 12, right: 12, bottom: 12 });
  await page.mouse.click(8, 450);
  await expect.poll(async () => (await overlayState(page)).count).toBe(0);
});

test("on a narrow screen the menu opens as a sheet and a link closes it", async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 900 });
  await page.goto("/dashboard/settings/access-control");
  await page.getByRole("button", { name: "Open menu" }).first().click();
  await settle(page);
  expect((await overlayState(page)).rect).toMatchObject({ left: 12, top: 12 });
  const menu = page.locator("[data-overlay-panel]");
  await menu.getByRole("button", { name: /People/ }).click();
  await menu.getByRole("link", { name: /Approvals/ }).click();
  await expect(page).toHaveURL(/\/dashboard\/approvals/);
  await expect.poll(async () => (await overlayState(page)).count).toBe(0);
});

/** Signed in as an employee: the portal, without the dashboard. */
async function signInAsEmployee(page: import("@playwright/test").Page) {
  const session = recorded.session;
  // The recording keeps the permissions as a JSON string.
  const raw = session.permissions as unknown;
  const keys: string[] = typeof raw === "string" ? JSON.parse(raw) : (raw as string[]);
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({
      json: {
        ...session,
        user: { ...session.user, role: "employee" },
        permissions: keys.filter((key) => key !== "dashboard.login"),
      },
    }),
  );
}

test("on a phone, More opens as a bottom sheet", async ({ page }) => {
  // The tab bar is the portal's, for people without the dashboard.
  await signInAsEmployee(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ess/leave");
  await page.getByRole("button", { name: /more/i }).last().click();
  await settle(page, 500);
  expect((await overlayState(page)).rect).toMatchObject({ left: 0, bottom: 0, width: 390 });
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await overlayState(page)).count).toBe(0);
});

test("someone with the dashboard sees their own pages under My HR, in one sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/ess/leave");
  const sidebar = page.getByRole("navigation").first();
  await expect(sidebar.getByRole("heading", { name: "My HR" })).toBeVisible();
  await expect(sidebar.getByRole("link", { name: "Leave", exact: true })).toHaveAttribute("aria-current", "page");
  // There's nothing to switch: no My HR / Work toggle.
  await expect(page.getByRole("radio", { name: "Work" })).toHaveCount(0);
});
