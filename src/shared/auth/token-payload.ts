/**
 * What an access token says, unchecked: the API is what verifies it. Null if
 * it isn't one.
 */
export function readToken(token: string | null | undefined): { sub?: string; exp?: number } | null {
  try {
    const payload = token!.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}
