/** Only links back inside the app, so ?back= can't send anyone elsewhere. */
export function safeBack(value: string | null | undefined, fallback: string): string;
export function safeBack(value: string | null | undefined): string | null;
export function safeBack(value: string | null | undefined, fallback?: string) {
  return value && /^\/(dashboard|ess)(\/|$)/.test(value) && !value.startsWith("//") ? value : (fallback ?? null);
}
