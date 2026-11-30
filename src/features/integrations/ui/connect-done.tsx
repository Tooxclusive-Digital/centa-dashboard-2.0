"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FiAlertCircle, FiCheckCircle } from "react-icons/fi";

import { Button } from "@/shared/ui/button";

import { PROVIDER_NAMES, RESULT_CHANNEL, RESULT_MESSAGE } from "../use-connect";

/**
 * Where a connect popup ends when it can't message the tab that opened it.
 * Tells that tab over a same-origin channel, then closes; if the browser
 * won't let it close, says so.
 */
export function ConnectDone() {
  const params = useSearchParams();
  const provider = params.get("integration") ?? "";
  const ok = params.get("result") === "connected";
  const name = PROVIDER_NAMES[provider] ?? "The integration";
  const [stillOpen, setStillOpen] = useState(false);

  useEffect(() => {
    if (!provider) return;
    const message = { type: RESULT_MESSAGE, provider, ok };
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(RESULT_CHANNEL);
      channel.postMessage(message);
      channel.close();
    }
    try {
      window.opener?.postMessage(message, window.location.origin);
    } catch {
      // The opener is gone or elsewhere: the channel above covers it.
    }
    window.close();
    // Browsers keep a window open that a script didn't open itself.
    const timer = window.setTimeout(() => setStillOpen(true), 400);
    return () => window.clearTimeout(timer);
  }, [provider, ok]);

  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-4">
      <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-[20px] border border-line-soft bg-white p-8 text-center">
        {ok ? (
          <FiCheckCircle className="text-[32px] text-success" aria-hidden="true" />
        ) : (
          <FiAlertCircle className="text-[32px] text-danger" aria-hidden="true" />
        )}
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-xl font-semibold text-ink">
            {ok ? `${name} is connected` : `${name} didn’t connect`}
          </h1>
          <p className="text-sm text-ink-3">
            {stillOpen
              ? "You can close this window and carry on in CentaHR."
              : ok
                ? "Finishing up…"
                : "Close this window and try again from CentaHR."}
          </p>
        </div>
        {stillOpen ? (
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => window.close()}>Close window</Button>
            <Button variant="outline" asChild>
              <Link href="/dashboard/settings/integrations">Back to CentaHR</Link>
            </Button>
          </div>
        ) : null}
      </div>
    </main>
  );
}
