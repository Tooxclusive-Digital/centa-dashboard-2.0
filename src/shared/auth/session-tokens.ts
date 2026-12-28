import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { getCsrfToken, getSession, signOut } from "next-auth/react";

import { logClientEvent } from "@/lib/logger/client-logger";
import { backendUrl } from "@/lib/backend-url";

/**
 * The current backend tokens, shared by every request.
 *
 * Refreshing can't go through NextAuth's `update()`: it flips the session to
 * "loading", and the layouts unmount the page while that's true. So the new
 * token is kept here for this tab and written to the session cookie directly.
 */
let accessToken: string | null = null;
let refreshToken: string | null = null;
let lastSessionToken: string | null = null;
let refreshing: Promise<string> | null = null;

const EXPIRY_MARGIN_MS = 5000;

export function syncSessionTokens(
  tokens?: { accessToken: string; refreshToken: string | null } | null,
) {
  if (!tokens?.accessToken) {
    accessToken = refreshToken = lastSessionToken = null;
    return;
  }
  refreshToken = tokens.refreshToken;
  // A session still holding a token we've replaced must not undo the refresh.
  if (tokens.accessToken !== lastSessionToken) {
    lastSessionToken = tokens.accessToken;
    accessToken = tokens.accessToken;
  }
}

function isExpiring(token: string) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload)) as { exp?: number };
    return typeof exp === "number" && exp * 1000 - Date.now() < EXPIRY_MARGIN_MS;
  } catch {
    return false;
  }
}

async function updateSessionCookie(data: Record<string, unknown>) {
  const csrfToken = await getCsrfToken();
  await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ csrfToken, data }),
  });
}

async function saveToSessionCookie(token: string, expiresIn?: number) {
  try {
    await updateSessionCookie({
      backendTokens: { accessToken: token, expiresIn },
      // Their plan or role may have changed since they signed in. The menus
      // pick it up when they next open or come back to the tab.
      refreshPermissions: true,
    });
  } catch {
    // Not fatal: the next page load just refreshes again.
  }
}

/** After a change of plan: opens the new pages without signing in again. */
export async function refreshPermissions() {
  try {
    await updateSessionCookie({ refreshPermissions: true });
    // NextAuth tells every tab, this one included, to read the cookie again.
    // Unlike its update(), that doesn't show the session as loading.
    await getSession();
  } catch {
    // Not fatal: they get them when the token is next renewed.
  }
}

async function requestNewToken() {
  const token = refreshToken;
  if (!token) throw new Error("No refresh token");

  const response = await fetch(
    `${backendUrl()}/api/auth/refresh`,
    { method: "POST", headers: { authorization: `Refresh ${token}` } },
  );

  if (response.status === 401 || response.status === 403) {
    await signOut({ callbackUrl: "/login" });
    throw new Error("Session expired");
  }
  if (!response.ok) throw new Error(`Refresh failed: ${response.status}`);

  const body = await response.json();
  const data = body?.data ?? body;
  if (!data?.accessToken) throw new Error("Refresh returned no token");

  accessToken = data.accessToken as string;
  void saveToSessionCookie(accessToken, data.expiresIn);
  return accessToken;
}

/** Parallel requests share one refresh. */
export function refreshAccessToken() {
  refreshing ??= requestNewToken().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function usableToken() {
  if (accessToken && refreshToken && isExpiring(accessToken)) {
    try {
      return await refreshAccessToken();
    } catch {
      return accessToken;
    }
  }
  return accessToken;
}

type RetriableConfig = InternalAxiosRequestConfig & {
  _retried?: boolean;
  sent?: boolean;
};

type InstrumentedInstance = AxiosInstance & {
  __authInterceptors?: { request: number; response: number };
};

/** Registers one pair of interceptors, however many components use axios. */
export function installAuthInterceptors(instance: InstrumentedInstance) {
  // Hot reloads run this again; don't stack another pair on top.
  if (instance.__authInterceptors) {
    instance.interceptors.request.eject(instance.__authInterceptors.request);
    instance.interceptors.response.eject(instance.__authInterceptors.response);
  }

  const request = instance.interceptors.request.use(async (config) => {
    const token = await usableToken();
    const current = config.headers.Authorization;
    // Callers often pass the token from an old render; the newest one wins.
    if (token && (!current || String(current).startsWith("Bearer "))) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  const response = instance.interceptors.response.use(
    (ok) => ok,
    async (error: AxiosError) => {
      const original = error.config as RetriableConfig | undefined;
      if (!original) return Promise.reject(error);

      const status = error.response?.status;
      const { code } = error;

      // Retry on connection blips before anything else.
      if (
        (code === "ERR_NAME_NOT_RESOLVED" ||
          code === "ERR_NETWORK" ||
          code === "ECONNREFUSED") &&
        !original._retried
      ) {
        original._retried = true;
        await new Promise((resolve) => setTimeout(resolve, 1500));
        logClientEvent("warn", "Network blip — retrying request", {
          kind: "network_retry",
          url: original.url,
          method: original.method,
          code,
        });
        return instance(original);
      }

      // A support session that's ended or run out: it can't be renewed, so
      // sign out rather than leave every page failing.
      const errorCode = (error.response?.data as { error?: { code?: string } } | undefined)?.error?.code;
      if (
        (status === 403 && errorCode === "SUPPORT_SESSION_ENDED") ||
        (status === 401 && accessToken && !refreshToken)
      ) {
        await signOut({ callbackUrl: "/login" });
        return Promise.reject(error);
      }

      if (status === 401 && !original.sent && refreshToken) {
        original.sent = true;
        try {
          const token = await refreshAccessToken();
          original.headers.Authorization = `Bearer ${token}`;
          return instance(original);
        } catch (refreshError) {
          logClientEvent("error", "Auth refresh failed", {
            kind: "auth_refresh_failed",
            url: original.url,
            method: original.method,
            status,
            originalMessage: error.message,
            refreshMessage: (refreshError as Error)?.message,
          });
          return Promise.reject(refreshError);
        }
      }

      return Promise.reject(error);
    },
  );

  instance.__authInterceptors = { request, response };
}
