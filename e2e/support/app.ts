import { test as base, expect, type Page } from "@playwright/test";

import recorded from "../fixtures/api.json";

type Recorded = { status: number; body: unknown };
const api = recorded.api as Record<string, Recorded>;

/**
 * Every page starts signed in as the demo HR manager, and every API call is
 * answered from the recording. Anything unrecorded gets an empty success,
 * and is listed in `unrecorded` so a test can show what it missed. Nothing
 * leaves the machine.
 */
export const test = base.extend<{ unrecorded: string[]; pageErrors: string[] }>({
  unrecorded: async ({}, use) => use([]),
  pageErrors: async ({}, use) => use([]),
  page: async ({ page, unrecorded, pageErrors }, use) => {
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.route(/^(?!http:\/\/localhost)https?:\/\//, (route) => route.abort());
    await page.route("**/api/auth/session", (route) => route.fulfill({ json: recorded.session }));
    await page.route("**/backend/**", (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const path = url.pathname.replace(/^\/backend/, "");
      const hit = api[`${request.method()} ${path}${url.search}`] ?? api[`${request.method()} ${path}`];
      if (hit) return route.fulfill({ status: hit.status, json: hit.body });
      unrecorded.push(`${request.method()} ${path}`);
      return route.fulfill({ json: { status: "success", data: request.method() === "GET" ? [] : {} } });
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
      scrollLocked: document.documentElement.style.overflow === "hidden",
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
