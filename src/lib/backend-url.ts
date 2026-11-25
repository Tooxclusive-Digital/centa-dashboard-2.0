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
