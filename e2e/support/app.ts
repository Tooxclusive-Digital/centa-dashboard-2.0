import { test as base, expect, type Page } from "@playwright/test";
import { encode } from "next-auth/jwt";

import recorded from "../fixtures/api.json";
import empty from "../fixtures/empty.json";

type Recorded = { status: number; body: unknown };
const api = recorded.api as Record<string, Recorded>;
/** Answers with a shape of their own when there's nothing yet; everything else is an empty list. */
const emptyAnswers = empty.api as Record<string, unknown>;

/** The web server's secret (playwright.config.ts), so it can read the session cookie. */
const AUTH_SECRET = "e2e-only-secret";
const SESSION_COOKIE = "authjs.session-token";
/** Auth.js keeps a long session in numbered cookies of at most this length. */
const COOKIE_CHUNK = 3936;

/**
 * Who's signed in: HR (the recorded demo HR manager), a manager (the
 * dashboard, but no settings) or an employee (the portal only).
 */
export type Persona = "hr" | "manager" | "employee";

/** What HR has been given since the recording was made. */
const HR_SINCE = ["learning.manage"];

/** The recorded session as that person. The recording keeps permissions as a JSON string, as sign-in does. */
export function sessionFor(persona: Persona) {
  const session = recorded.session;
  const keys = JSON.parse(session.permissions) as string[];
  if (persona === "hr") return { ...session, permissions: JSON.stringify([...new Set([...keys, ...HR_SINCE])]) };
  return {
    ...session,
    user: { ...session.user, role: persona },
    permissions: JSON.stringify(persona === "manager" ? keys : keys.filter((key) => key !== "dashboard.login")),
  };
}

/** The same session as the server reads it: a signed cookie, in pieces if it's long. */
async function sessionCookies(persona: Persona, baseURL: string) {
  const session = sessionFor(persona);
  const value = await encode({
    token: {
      user: session.user,
      permissions: session.permissions,
      employeeId: session.employeeId,
      activeWorkspace: session.activeWorkspace,
    },
    secret: AUTH_SECRET,
    salt: SESSION_COOKIE,
  });
  const pieces = value.match(new RegExp(`.{1,${COOKIE_CHUNK}}`, "g")) ?? [value];
  const named = pieces.length === 1 ? [[SESSION_COOKIE, value]] : pieces.map((piece, i) => [`${SESSION_COOKIE}.${i}`, piece]);
  return named.map(([name, cookie]) => ({ name, value: cookie, url: baseURL }));
}

/** Signs the page in as someone else, in the browser and on the server, from the next navigation on. */
export async function signInAs(page: Page, persona: Persona) {
  const baseURL = test.info().project.use.baseURL ?? "";
  await page.route("**/api/auth/session", (route) => route.fulfill({ json: sessionFor(persona) }));
  await page.context().clearCookies({ name: /^authjs\.session-token/ });
  await page.context().addCookies(await sessionCookies(persona, baseURL));
}

/**
 * Every page starts signed in as the demo HR manager, and every API call is
 * answered from the recording. Anything unrecorded gets the answer of a
 * company with nothing there yet (fixtures/empty.json, else an empty
 * success), and is listed in `unrecorded` so a test can show what it missed. Nothing
 * leaves the machine.
 */
export const test = base.extend<{ unrecorded: string[]; pageErrors: string[] }>({
  unrecorded: async ({}, use) => use([]),
  pageErrors: async ({}, use) => use([]),
  page: async ({ page, unrecorded, pageErrors, baseURL }, use) => {
    page.on("pageerror", (error) => pageErrors.push(error.message));
    // The server checks the session too (src/proxy.ts, for settings).
    await page.context().addCookies(await sessionCookies("hr", baseURL ?? ""));

    await page.route(/^(?!http:\/\/localhost)https?:\/\//, (route) => route.abort());
    await page.route("**/api/auth/session", (route) => route.fulfill({ json: sessionFor("hr") }));
    await page.route("**/backend/**", (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname.replace(/^\/backend/, "");
      const hit = api[`${request.method()} ${path}${url.search}`] ?? api[`${request.method()} ${path}`];
      if (hit) return route.fulfill({ status: hit.status, json: hit.body });
      unrecorded.push(`${request.method()} ${path}`);
      const nothingYet = emptyAnswers[`${request.method()} ${path}`];
      return route.fulfill({
        json: nothingYet ?? { status: "success", data: request.method() === "GET" ? [] : {} },
      });
    });

    await use(page);
  },
});

export { expect };

/** The open overlays and what the page around them is doing. */
export function overlayState(page: Page) {
  return page.evaluate(() => {
    const roots = [...document.querySelectorAll("[data-overlay-root]")];
    const top = roots[roots.length - 1];
    const panel = top?.querySelector<HTMLElement>("[data-overlay-panel]");
    const labelId = panel?.getAttribute("aria-labelledby");
    const rect = panel?.getBoundingClientRect();
    const active = document.activeElement as HTMLElement | null;
    return {
      count: roots.length,
      role: panel?.getAttribute("role") ?? null,
      modal: panel?.getAttribute("aria-modal") ?? null,
      title: labelId ? (document.getElementById(labelId)?.textContent?.trim() ?? null) : null,
      state: panel?.dataset.state ?? null,
      pageInert: [...document.body.children]
        .filter((element) => !element.hasAttribute("data-overlay-root"))
        .some((element) => element.hasAttribute("inert")),
      scrollLocked: document.body.style.overflow === "hidden",
      focusInside: Boolean(top && active && top.contains(active)),
      focused: (active?.getAttribute("aria-label") || active?.textContent || active?.tagName || "").trim(),
      rect: rect
        ? {
            left: Math.round(rect.left),
            top: Math.round(rect.top),
            right: Math.round(window.innerWidth - rect.right),
            bottom: Math.round(window.innerHeight - rect.bottom),
            width: Math.round(rect.width),
          }
        : null,
    };
  });
}

/** Waits for the page's data and its opening animations to settle. */
export async function settle(page: Page, ms = 400) {
  await page.waitForLoadState("load");
  await page.waitForTimeout(ms);
}
