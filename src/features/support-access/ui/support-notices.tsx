"use client";

import { useState } from "react";
import { format, isValid, parseISO } from "date-fns";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { signOut, useSession } from "next-auth/react";

import { isFullAdminRole } from "@/features/app-shell/config/app-nav";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { ShieldCheckIcon } from "@/shared/ui/icons";

type ActiveSupportAccess = {
  id: string;
  reason: string;
  sessionExpiresAt: string | null;
  operatorName: string;
};

const when = (value: string | null | undefined, pattern: string) => {
  const date = value ? parseISO(value) : null;
  return date && isValid(date) ? format(date, pattern) : null;
};

/**
 * For support, working in a company's account: whose account it is and
 * when the session ends, so it's never mistaken for their own.
 */
function SupportSessionStrip() {
  const { data: session } = useSession();
  const support = session?.support;
  if (!support) return null;
  const ends = when(support.endsAt, "HH:mm");
  const name = [session?.user?.firstName, session?.user?.lastName].filter(Boolean).join(" ");

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-primary px-4 py-2.5 text-white sm:px-6">
      <p className="text-sm">
        <span className="font-semibold">Support session in {support.companyName}</span>, working as {name || "the account holder"}.
        {ends ? ` This session ends at ${ends}.` : ""}
      </p>
      <Button
        size="sm"
        variant="outline"
        className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
        onClick={() => signOut({ callbackUrl: "/login" })}
      >
        End session
      </Button>
    </div>
  );
}

/**
 * For the company's admins and HR: CentaHR support is working in the
 * account, why, and a way to end it. Not dismissible: seeing it and
 * stopping it is what makes letting support in acceptable.
 */
function SupportAccessBanner() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const eligible =
    Boolean(session?.backendTokens?.accessToken) && !session?.support && isFullAdminRole(session?.user?.role);

  // Polled, so it shows soon after approving from email, and goes when ended.
  const { data: active } = useQuery<ActiveSupportAccess | null>({
    queryKey: ["support-access", "active"],
    enabled: eligible,
    refetchInterval: 60_000,
    queryFn: async () => {
      const data = (await axios.get("/api/account/support-access/active")).data?.data;
      // Only a real grant shows the banner.
      return data && typeof data === "object" && "id" in data ? (data as ActiveSupportAccess) : null;
    },
  });
  if (!eligible || !active) return null;

  const until = when(active.sessionExpiresAt, "d MMM, HH:mm");
  const end = async () => {
    setEnding(true);
    setError(null);
    try {
      await axios.post(`/api/account/support-access/${active.id}/revoke`);
      // Support may have changed things; what's on screen came before that.
      await queryClient.invalidateQueries();
    } catch {
      setError("Couldn’t end access. Try again.");
    } finally {
      setEnding(false);
    }
  };

  return (
    <div
      role="status"
      className="flex flex-col gap-3 border-b border-warning/30 bg-warning-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-warning-ink" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-warning-ink">
            {active.operatorName} from CentaHR support can work in your account{until ? ` until ${until}` : ""}
          </p>
          <p className="mt-0.5 break-words text-sm text-ink-2">{active.reason}</p>
          {error ? <p className="mt-1 text-sm text-danger-ink">{error}</p> : null}
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={end} disabled={ending} className="shrink-0 bg-white">
        {ending ? "Ending…" : "End access"}
      </Button>
    </div>
  );
}

/** Both notices, at the top of every page. */
export function SupportNotices() {
  return (
    <>
      <SupportSessionStrip />
      <SupportAccessBanner />
    </>
  );
}
