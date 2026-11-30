"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { extractErrorMessage } from "@/shared/utils/errorHandler";

import { useConnectUrl, type CalendarProvider } from "./api";

export const PROVIDER_NAMES: Record<string, string> = {
  google_calendar: "Google Calendar",
  microsoft_calendar: "Outlook Calendar",
  slack: "Slack",
};

/**
 * Connecting goes to the provider's sign-in page in this tab and comes back
 * here (the API sends people back to the page they started on). A full
 * redirect works on phones and isn't cut off the way sign-in popups can be.
 */
export function useConnect() {
  const getUrl = useConnectUrl();
  const [pending, setPending] = useState<CalendarProvider | "slack" | null>(null);

  const connect = async (target: CalendarProvider | "slack") => {
    setPending(target);
    try {
      window.location.assign(await getUrl(target));
    } catch (error) {
      setPending(null);
      toast.error(extractErrorMessage(error));
    }
  };

  return { connect, pending };
}

/** After coming back from a provider: says how it went, then tidies the URL. */
export function useConnectResult() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const shown = useRef(false);

  useEffect(() => {
    const integration = params.get("integration");
    const result = params.get("result");
    if (!integration || !result || shown.current) return;
    shown.current = true;
    const name = PROVIDER_NAMES[integration] ?? "The integration";
    if (result === "connected") toast.success(`${name} is connected`);
    else toast.error(`${name} didn’t connect. Please try again.`);
    const rest = new URLSearchParams(params.toString());
    rest.delete("integration");
    rest.delete("result");
    const query = rest.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [params, pathname, router]);
}
