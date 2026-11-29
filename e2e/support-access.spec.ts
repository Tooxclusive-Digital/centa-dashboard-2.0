import recorded from "./fixtures/api.json";
import { expect, settle, test } from "./support/app";

/*
 * CentaHR support access, as the dashboard shows it: a strip telling
 * support whose account they're in, a banner telling the company's admins
 * support has access (with a way to end it), and the page a support
 * session starts on.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

const GRANT_ID = "00000000-0000-4000-8000-000000000301";

test("support sees whose account they're working in", async ({ page }) => {
  await page.route("**/api/auth/session", (route) =>
    route.fulfill({
      json: {
        ...recorded.session,
        support: {
          grantId: GRANT_ID,
          companyName: "Acme Ltd",
          operatorName: "Ada Support",
          endsAt: "2026-11-29T14:30:00.000Z",
          accessUntil: "2026-12-06T10:00:00.000Z",
        },
      },
    }),
  );
  await page.goto("/dashboard/performance/goals");
  await settle(page);

  await expect(page.getByText("Support session in Acme Ltd")).toBeVisible();
  await expect(page.getByRole("button", { name: "End session" })).toBeVisible();
  // The company's banner isn't for support.
  await expect(page.getByRole("button", { name: "End access" })).toHaveCount(0);
});

test("the company's admins see support has access, and can end it", async ({ page }) => {
  await page.route("**/backend/api/account/support-access/active", (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: {
          id: GRANT_ID,
          reason: "Fix the November payroll run that won’t approve.",
          operatorName: "Ada Support",
          sessionExpiresAt: "2026-12-06T10:00:00.000Z",
        },
      },
    }),
  );
  const ended = page.waitForRequest(
    (request) => request.method() === "POST" && request.url().endsWith(`/support-access/${GRANT_ID}/revoke`),
  );
  await page.route(`**/backend/api/account/support-access/${GRANT_ID}/revoke`, (route) =>
    route.fulfill({ json: { status: "success", data: { status: "revoked" } } }),
  );

  await page.goto("/dashboard/performance/goals");
  await settle(page);

  const banner = page.getByRole("status").filter({ hasText: "from CentaHR support" });
  await expect(banner).toContainText("Ada Support from CentaHR support can work in your account");
  await expect(banner).toContainText("Fix the November payroll run");
  await banner.getByRole("button", { name: "End access" }).click();
  await ended;
});

test("a used or expired session link says so", async ({ page }) => {
  await page.route("**/api/support-access/redeem", (route) =>
    route.fulfill({ status: 403, json: { message: "This link has already been used or has expired." } }),
  );
  await page.goto("/support-access/enter?code=used-code-used-code-used");
  await settle(page);

  await expect(page.getByRole("heading", { name: "Can’t start the support session" })).toBeVisible();
  await expect(page.getByText("This link has already been used or has expired.")).toBeVisible();
});
