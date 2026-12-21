import { expect, sessionFor, settle, signInAs, test } from "./support/app";
import type { Page } from "@playwright/test";

const colleague = { id: "e2e-ada", firstName: "Ada", lastName: "Obi", employeeNumber: "EMP-2", email: "ada@ui.test" };

/** The portal home, signed in as an employee who may give shoutouts. (Anyone with the dashboard gets its Home instead.) */
async function openHome(page: Page, { shoutouts = true } = {}) {
  const session = sessionFor("employee");
  const permissions = JSON.stringify([...(JSON.parse(session.permissions) as string[]), "announcements.shoutout"]);
  const sent: unknown[] = [];
  const posts: Record<string, unknown>[] = [
    { id: "post-1", title: "Office closed on Friday", kind: "announcement", createdBy: "Ty Hr", publishedAt: "2026-12-20T09:00:00.000Z" },
  ];
  const ok = (data: unknown) => ({ json: { status: "success", data } });

  await signInAs(page, "employee");
  await page.route("**/api/auth/session", (route) => route.fulfill({ json: { ...session, permissions } }));
  await page.route("**/backend/api/company/employee-summary/*", (route) =>
    route.fulfill(
      ok({
        allHolidays: [],
        recentLeaves: [],
        announcements: [],
        leaveBalance: { total: 12, breakdown: [{ type: "Annual leave", balance: 12 }] },
        pendingChecklists: [],
        upcomingBirthdays: [],
      }),
    ),
  );
  await page.route("**/backend/api/clock-in-out/status/*", (route) => route.fulfill(ok({ checkInTime: null, checkOutTime: null })));
  await page.route("**/backend/api/feed/settings", (route) =>
    route.fulfill(ok({ birthdays: false, anniversaries: true, welcomes: true, shoutouts })),
  );
  await page.route("**/backend/api/feed/values", (route) =>
    route.fulfill(ok([{ id: "value-1", name: "Customer first", description: null, sortOrder: 0 }])),
  );
  await page.route("**/backend/api/employees/all/summary*", (route) => route.fulfill(ok([colleague])));
  await page.route("**/backend/api/announcement?*", (route) => route.fulfill(ok(posts)));
  await page.route("**/backend/api/feed/shoutouts", (route) => {
    sent.push(route.request().postDataJSON());
    posts.unshift({ id: "post-2", title: "Shoutout to Ada Obi", kind: "shoutout", createdBy: "Ty Hr", publishedAt: new Date().toISOString() });
    return route.fulfill(ok({ id: "post-2" }));
  });

  await page.goto("/ess");
  await expect(page.getByRole("region", { name: "Clock in", exact: true })).toBeVisible();
  await settle(page);
  await expect(page).toHaveURL(/\/ess$/);
  return sent;
}

const box = async (page: Page, name: string) => {
  const found = await page.getByRole("region", { name, exact: true }).boundingBox();
  if (!found) throw new Error(`${name} isn't on the page`);
  return found;
};

test("the portal home puts shoutouts and the feed first, with the clock on the right", async ({ page, pageErrors }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHome(page);

  const [form, feed, clock] = [await box(page, "Give a shoutout"), await box(page, "Feed"), await box(page, "Clock in")];
  expect(feed.y).toBeGreaterThan(form.y + form.height);
  expect(feed.y, "the feed starts on the first screen").toBeLessThan(700);
  expect(clock.x).toBeGreaterThan(form.x + form.width);

  // What you can do is in one row above the form, and birthdays are on the right.
  const [actions, dates, birthdays] = [await box(page, "Quick actions"), await box(page, "Coming up"), await box(page, "Birthdays")];
  expect(actions.x).toBeLessThan(clock.x);
  expect(Math.abs(actions.y - clock.y)).toBeLessThan(2);
  expect(actions.y + actions.height).toBeLessThan(form.y);
  expect(dates.y).toBeGreaterThan(feed.y + feed.height);
  expect(Math.abs(birthdays.x - clock.x)).toBeLessThan(2);
  // Their labels fit, on a small laptop too.
  for (const width of [1440, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const spilling = await page
      .getByRole("region", { name: "Quick actions" })
      .getByRole("link")
      .evaluateAll((links) => links.filter((link) => link.scrollWidth > link.clientWidth).map((link) => link.textContent));
    expect(spilling, `at ${width}`).toEqual([]);
  }

  // Nothing in the narrow clock card spills out of it.
  const clockCard = page.getByRole("region", { name: "Clock in", exact: true });
  expect(await clockCard.evaluate((card) => card.scrollWidth - card.clientWidth)).toBeLessThanOrEqual(0);
  // The form is already here, so the feed doesn't offer the pop-up too.
  await expect(page.getByRole("button", { name: "Give a shoutout" })).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});

test("a shoutout is sent from the page, and shows in the feed under it", async ({ page }) => {
  const sent = await openHome(page);
  const form = page.getByRole("region", { name: "Give a shoutout", exact: true });
  const send = form.getByRole("button", { name: "Send shoutout" });

  await send.click();
  await expect(form.getByRole("alert")).toHaveText("Choose who it’s for.");

  await form.getByRole("combobox").click();
  await page.getByRole("option", { name: /Ada Obi/ }).click();
  await form.getByRole("textbox", { name: "Message" }).fill("Stayed late to finish the stock count.");
  await form.getByRole("button", { name: "Customer first" }).click();
  await send.click();

  await expect(page.getByText("Shoutout sent to Ada")).toBeVisible();
  expect(sent).toEqual([{ recipientId: colleague.id, message: "Stayed late to finish the stock count.", valueId: "value-1" }]);
  // Empty again for the next one, and the new post is at the top of the feed.
  await expect(form.getByRole("textbox", { name: "Message" })).toHaveValue("");
  await expect(form.getByRole("combobox")).toContainText("Who’s it for?");
  await expect(page.getByRole("region", { name: "Feed", exact: true }).getByRole("listitem").first()).toContainText("Shoutout to Ada Obi");
});

test("with shoutouts off, the feed is first and there's no form", async ({ page }) => {
  await openHome(page, { shoutouts: false });
  await expect(page.getByRole("region", { name: "Feed", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Give a shoutout", exact: true })).toHaveCount(0);
});

test("on a phone the clock stays on top, then the shoutout form and the feed", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openHome(page);
  const [clock, form, feed] = [await box(page, "Clock in"), await box(page, "Give a shoutout"), await box(page, "Feed")];
  expect(form.y).toBeGreaterThan(clock.y + clock.height);
  expect(feed.y).toBeGreaterThan(form.y + form.height);
  const [leave, dates, birthdays] = [await box(page, "Leave balance"), await box(page, "Coming up"), await box(page, "Birthdays")];
  expect(leave.y).toBeGreaterThan(feed.y + feed.height);
  expect(dates.y).toBeGreaterThan(leave.y + leave.height);
  expect(birthdays.y).toBeGreaterThan(dates.y + dates.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("a course to finish shows on the portal home, with its next lesson, and nothing shows without one", async ({ page, pageErrors }) => {
  const course = {
    slug: "salescenta-till",
    title: "SalesCenta: Till",
    summary: "",
    status: "late",
    done: 2,
    total: 9,
    changed: 0,
    dueOn: "2026-12-10",
    completedAt: null,
    hasCertificate: false,
    next: { code: "T-03", title: "Sell at the till" },
    colour: "plum",
    picture: { on: "web", alt: "The till", path: "/pos", body: [{ is: "head", title: "Point of sale" }] },
  };
  let mine: object[] = [course, { ...course, slug: "salescenta-sales", status: "finished", done: 13, total: 13, next: null }];
  await page.route("**/backend/api/learning/my", (route) => route.fulfill({ json: { status: "success", data: mine } }));

  await page.setViewportSize({ width: 1440, height: 900 });
  await openHome(page);
  const card = page.getByRole("region", { name: "My learning", exact: true });
  await expect(card).toContainText("2 of 9 lessons");
  await expect(card.getByText("Late. It was due on 10 Dec")).toBeVisible();
  await expect(card.getByRole("link", { name: "Carry on" })).toHaveAttribute("href", "/ess/learning/salescenta-till/T-03");
  await expect(card.getByRole("link", { name: "Open" })).toHaveAttribute("href", "/ess/learning");

  mine = [];
  await openHome(page);
  await expect(card).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});
