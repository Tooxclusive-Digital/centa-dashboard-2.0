import { expect, settle, test } from "./support/app";

/*
 * One-to-ones. Opening Schedule crashed the page ("Invalid time value"):
 * the date field read "2026-11-28T09:00" as a plain date. The time box
 * wasn't wired up either, so the chosen time was lost.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

test("scheduling a one-to-one sends the day and time chosen", async ({ page }) => {
  // A manager: someone reports to them, so they can schedule.
  await page.route("**/backend/api/approvals/summary", (route) =>
    route.fulfill({ json: { status: "success", data: { count: 0, escalated: 0, hasTeam: true, relevant: true } } }),
  );
  const sent = page.waitForRequest(
    (request) => request.method() === "POST" && /\/backend\/api\/one-on-ones$/.test(request.url()),
  );
  await page.route("**/backend/api/one-on-ones", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ json: { status: "success", data: { id: "00000000-0000-4000-8000-000000000001" } } })
      : route.fallback(),
  );

  await page.goto("/dashboard/performance/one-on-ones");
  await page.getByRole("button", { name: "Schedule" }).click();
  await settle(page);

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: /pick a date/i })).toHaveCount(0);
  await expect(dialog.getByLabel("Time")).toHaveValue("09:00");

  await dialog.getByRole("combobox").click();
  await page.getByRole("option").first().click();
  await dialog.getByLabel("Time").fill("14:30");
  await dialog.getByRole("button", { name: "Schedule" }).click();

  const body = (await sent).postDataJSON() as { scheduledFor: string };
  const when = new Date(body.scheduledFor);
  expect([when.getHours(), when.getMinutes()]).toEqual([14, 30]);
});
