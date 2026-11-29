/**
 * Where API calls go.
 *
 * In the browser, through this app's own `/backend` path, which
 * next.config.mjs forwards to the API. Calls then stay on the dashboard's
 * address: no CORS preflight before each one, and the hop from the
 * dashboard's server to the API runs over Railway's private network.
 *
 * On the dashboard's server (sign-in, Google routes), straight to the API.
 */
export const BACKEND_PROXY_PATH = "/backend";

/** The API's address as the dashboard's server reaches it. */
export function serverBackendUrl(): string {
  return (process.env.API_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/+$/, "");
}

export function backendUrl(): string {
  return typeof window === "undefined" ? serverBackendUrl() : BACKEND_PROXY_PATH;
}

/**
 * The headers that tell the API who the visitor is, copied from the
 * browser's request for calls the dashboard's server makes on its behalf
 * (sign-in, support access). Without them the API records the dashboard's
 * own address in its audit log.
 *
 * Railway's edge sets X-Real-IP and Cloudflare sets CF-Connecting-IP, both
 * replacing any copy the browser sent. The API trusts CF-Connecting-IP only
 * when X-Real-IP is a Cloudflare address (backend src/common/http/client-ip.ts).
 */
export function visitorHeaders(req: Request): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const name of ["x-real-ip", "cf-connecting-ip"]) {
    const value = req.headers.get(name);
    if (value) headers[name] = value;
  }
  return headers;
}
