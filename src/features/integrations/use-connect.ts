"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { extractErrorMessage } from "@/shared/utils/errorHandler";

import { useConnectUrl, type CalendarProvider } from "./api";

export const PROVIDER_NAMES: Record<string, string> = {
  google_calendar: "Google Calendar",
  microsoft_calendar: "Outlook Calendar",
  slack: "Slack",
  salescenta: "SalesCenta",
};

/** Where the popup lands when it can't talk to this tab directly. */
export const DONE_PATH = "/integrations/done";
/** Same-origin channel between that page and the tab that opened it. */
export const RESULT_CHANNEL = "centa-integrations";
export const RESULT_MESSAGE = "CENTA_INTEGRATION_RESULT";

type Target = CalendarProvider | "slack" | "salescenta";
type Result = { provider: string; ok: boolean };

/** A result message from the API's callback page or the done page. */
export function readResult(data: unknown): Result | null {
  if (!data || typeof data !== "object") return null;
  const value = data as { type?: unknown; provider?: unknown; ok?: unknown };
  if (value.type !== RESULT_MESSAGE || typeof value.provider !== "string") return null;
  return { provider: value.provider, ok: value.ok === true };
}

function showResult({ provider, ok }: Result) {
  const name = PROVIDER_NAMES[provider] ?? "The integration";
  // One toast per result: it can arrive by message and by channel both.
  const id = `integration-${provider}`;
  // Our own wording: text sent by another window is never shown.
  if (ok) toast.success(`${name} is connected`, { id });
  else toast.error(`${name} didn’t connect. Please try again.`, { id });
}

function popupFeatures() {
  const width = 520;
  const height = 720;
  const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2);
  const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2);
  return `popup=yes,width=${width},height=${height},left=${Math.round(left)},top=${Math.round(top)}`;
}

/**
 * Connecting opens the provider's sign-in in a new window. When it's done,
 * the API's callback page tells this tab and closes. If the provider cut the
 * link between the windows (some sign-in pages do), the popup lands on
 * DONE_PATH instead, which tells this tab over a same-origin channel. With
 * popups blocked, it signs in in this tab and comes back.
 *
 * `onConnected` runs after a successful connection, e.g. to go on to the
 * next step.
 */
export function useConnect(options: { onConnected?: (provider: string) => void } = {}) {
  const getUrl = useConnectUrl();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<Target | null>(null);
  const popup = useRef<Window | null>(null);
  const watcher = useRef<number | null>(null);
  const onConnected = useRef(options.onConnected);
  useEffect(() => {
    onConnected.current = options.onConnected;
  });
  // The attempt in progress: a result can arrive twice (message and channel),
  // and the next step should only follow this tab's own attempt.
  const attempt = useRef<Target | null>(null);

  const stopWatching = () => {
    if (watcher.current) window.clearInterval(watcher.current);
    watcher.current = null;
    popup.current = null;
  };

  useEffect(() => {
    const finish = (result: Result | null) => {
      if (!result) return;
      if (watcher.current) window.clearInterval(watcher.current);
      watcher.current = null;
      popup.current = null;
      setPending(null);
      void queryClient.invalidateQueries({ queryKey: ["integrations"] });
      showResult(result);
      if (result.ok && attempt.current === result.provider) onConnected.current?.(result.provider);
      attempt.current = null;
    };
    const onMessage = (event: MessageEvent) => finish(readResult(event.data));
    window.addEventListener("message", onMessage);
    const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(RESULT_CHANNEL);
    if (channel) channel.onmessage = (event) => finish(readResult(event.data));
    return () => {
      window.removeEventListener("message", onMessage);
      channel?.close();
      if (watcher.current) window.clearInterval(watcher.current);
    };
  }, [queryClient]);

  const connect = async (target: Target) => {
    // Opened straight away, while the click still counts as the person's own.
    const win = window.open("", "centa-connect", popupFeatures());
    setPending(target);
    attempt.current = target;

    if (!win) {
      try {
        window.location.assign(await getUrl(target, window.location.href.split("#")[0]));
      } catch (error) {
        setPending(null);
        toast.error(extractErrorMessage(error));
      }
      return;
    }

    try {
      win.document.title = `Connecting ${PROVIDER_NAMES[target] ?? ""}`;
      win.document.body.style.cssText =
        "font-family:system-ui,sans-serif;color:#14212b;display:grid;place-items:center;height:100vh;margin:0";
      win.document.body.textContent = `Opening ${PROVIDER_NAMES[target] ?? "sign-in"}…`;
    } catch {
      // A window left open from an earlier try may be on another site.
    }

    try {
      win.location.href = await getUrl(target, `${window.location.origin}${DONE_PATH}`);
      win.focus();
      popup.current = win;
      // Closed without a result: stop waiting, and refresh in case it worked.
      if (watcher.current) window.clearInterval(watcher.current);
      watcher.current = window.setInterval(() => {
        if (!popup.current?.closed) return;
        stopWatching();
        setPending(null);
        void queryClient.invalidateQueries({ queryKey: ["integrations"] });
      }, 800);
    } catch (error) {
      win.close();
      setPending(null);
      toast.error(extractErrorMessage(error));
    }
  };

  return { connect, pending };
}

/** After signing in in this tab (popups blocked): says how it went, then tidies the URL. */
export function useConnectResult(options: { onConnected?: (provider: string) => void } = {}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const shown = useRef(false);
  const onConnected = useRef(options.onConnected);
  useEffect(() => {
    onConnected.current = options.onConnected;
  });

  useEffect(() => {
    const integration = params.get("integration");
    const result = params.get("result");
    if (!integration || !result || shown.current) return;
    shown.current = true;
    showResult({ provider: integration, ok: result === "connected" });
    const rest = new URLSearchParams(params.toString());
    rest.delete("integration");
    rest.delete("result");
    const query = rest.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    if (result === "connected") onConnected.current?.(integration);
  }, [params, pathname, router]);
}
