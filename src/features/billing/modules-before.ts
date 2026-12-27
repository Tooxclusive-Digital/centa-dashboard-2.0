import type { ModuleKey } from "./types";

const KEY = "billing.before";

/**
 * What was open before a payment, kept for the page they come back to from
 * Paystack, so it can say what's new. Only this tab needs it.
 */
export function rememberModules(reference: string, modules: ModuleKey[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ reference, modules }));
  } catch {
    // Storage is off: the page leaves out what's new.
  }
}

export function modulesBefore(reference: string): ModuleKey[] | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    return saved?.reference === reference && Array.isArray(saved.modules) ? saved.modules : null;
  } catch {
    return null;
  }
}
