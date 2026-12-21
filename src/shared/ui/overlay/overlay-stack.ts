/**
 * The open overlays, bottom to top, and what being modal means for the page:
 * everything outside the top overlay is `inert` (no clicks, no Tab, hidden
 * from screen readers), the page doesn't scroll, Escape closes the top one
 * and Tab stays inside it.
 *
 * Floating layers (dropdowns, selects, popovers) render straight into <body>
 * after the overlay opens, so they stay live and work inside a dialog.
 */

export type OverlayEntry = {
  /** The overlay's own element, a direct child of <body>. */
  root: HTMLElement;
  /** The focusable box the content sits in. */
  panel: HTMLElement;
  dismiss: () => void;
  closeOnEscape: boolean;
  /** Where focus goes back to when this overlay closes. */
  returnFocus: HTMLElement | null;
};

const stack: OverlayEntry[] = [];
const madeInert = new Set<Element>();
let lockedScroll: { overflow: string; paddingRight: string } | null = null;

/** Elements that must stay usable while an overlay is open. */
function staysLive(element: Element) {
  if (["SCRIPT", "STYLE", "LINK", "TEMPLATE", "NOSCRIPT"].includes(element.tagName)) return true;
  if (element.hasAttribute("data-overlay-keep")) return true;
  return (
    element.hasAttribute("data-radix-popper-content-wrapper") ||
    element.querySelector(":scope > [data-radix-popper-content-wrapper]") !== null
  );
}

function lockScroll() {
  if (lockedScroll) return;
  const { body } = document;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  lockedScroll = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
  // On <body>, where Radix locks it for a select or dropdown. Locking <html>
  // here as well would make <body> its own scroll box while a select is open
  // in the overlay, and the sticky sidebar would jump to the top of the page.
  body.style.overflow = "hidden";
  // Stops the page shifting sideways where scrollbars take up space.
  if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
}

function unlockScroll() {
  if (!lockedScroll) return;
  document.body.style.overflow = lockedScroll.overflow;
  document.body.style.paddingRight = lockedScroll.paddingRight;
  lockedScroll = null;
}

const TABBABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [contenteditable="true"], [tabindex]';

export function tabbables(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.closest("[inert], [hidden]") &&
      element.getClientRects().length > 0,
  );
}

function onKeyDown(event: KeyboardEvent) {
  const top = stack[stack.length - 1];
  if (!top) return;

  if (event.key === "Escape") {
    // A dropdown or select open inside the overlay has focus, and closes
    // first: only act when focus is in the overlay itself.
    const active = document.activeElement;
    const focusHere = !active || active === document.body || top.root.contains(active);
    if (event.defaultPrevented || !top.closeOnEscape || !focusHere) return;
    event.preventDefault();
    top.dismiss();
    return;
  }

  if (event.key !== "Tab") return;
  const active = document.activeElement as HTMLElement | null;
  // Focus is in a dropdown or select that belongs to the overlay: let it be.
  if (active && !top.root.contains(active)) return;
  const items = tabbables(top.panel);
  if (items.length === 0) {
    event.preventDefault();
    top.panel.focus();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && (active === first || active === top.panel)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

/** Re-applies inert, scroll lock and key handling for the current stack. */
function sync() {
  madeInert.forEach((element) => element.removeAttribute("inert"));
  madeInert.clear();

  const top = stack[stack.length - 1];
  if (!top) {
    unlockScroll();
    document.removeEventListener("keydown", onKeyDown, true);
    return;
  }

  lockScroll();
  // Capture phase: app code that stops key events (the data table's
  // actions cell does) mustn't stop Escape and Tab reaching the overlay.
  document.removeEventListener("keydown", onKeyDown, true);
  document.addEventListener("keydown", onKeyDown, true);

  for (const element of Array.from(document.body.children)) {
    if (element === top.root || staysLive(element) || element.hasAttribute("inert")) continue;
    element.setAttribute("inert", "");
    madeInert.add(element);
  }
}

/** Where an overlay closing right now gives focus back to. */
let handingBack: HTMLElement | null = null;

export function pushOverlay(entry: OverlayEntry) {
  // One overlay taking over from another (a loading screen, then what it was
  // loading): it gives focus back to where the first one would have. The same
  // goes for an overlay React mounts twice, as it does in development.
  const from = entry.returnFocus;
  if (handingBack && (!from || from === document.body || entry.root.contains(from))) entry.returnFocus = handingBack;
  stack.push(entry);
  sync();
}

export function removeOverlay(entry: OverlayEntry) {
  const index = stack.indexOf(entry);
  if (index === -1) return;
  const wasTop = index === stack.length - 1;
  stack.splice(index, 1);
  sync();

  // Back to whatever opened it, if that can still take focus. After React
  // finishes the current update: React puts focus back where it was before
  // an update (the closing panel), which would undo it.
  const target = entry.returnFocus;
  if (!wasTop || !target) return;
  handingBack = target;
  queueMicrotask(() => {
    handingBack = null;
    const active = document.activeElement;
    const userMovedOn = active && active !== document.body && !entry.root.contains(active);
    if (userMovedOn || !target.isConnected || target.closest("[inert]")) return;
    target.focus({ preventScroll: true });
  });
}

export function isTopOverlay(entry: OverlayEntry) {
  return stack[stack.length - 1] === entry;
}
