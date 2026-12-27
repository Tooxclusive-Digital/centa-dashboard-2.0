"use client";

import * as React from "react";

import { ClientGuard } from "@/lib/guard/ClientGuard";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";

import { useBilling } from "../api";
import type { BillingOverview } from "../types";

/**
 * Every billing page: managers and above may look, the summary is loaded
 * first, and paying is left to those who can.
 */
export function BillingPage({ children }: { children: (billing: BillingOverview) => React.ReactNode }) {
  return (
    <ClientGuard need={["dashboard.login", "billing.read"]} onMissing="/dashboard">
      <Loaded>{children}</Loaded>
    </ClientGuard>
  );
}

function Loaded({ children }: { children: (billing: BillingOverview) => React.ReactNode }) {
  const { data, isPending, refetch } = useBilling();
  if (isPending) return <BillingSkeleton />;
  if (!data) return <LoadError message="Billing didn’t load." onRetry={() => refetch()} />;
  return <>{children(data)}</>;
}

export function BillingSkeleton() {
  return (
    <div role="status" aria-label="Loading billing" className="flex flex-col gap-5">
      <Skeleton className="h-8 w-52" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Skeleton className="h-60 rounded-[20px]" />
        <Skeleton className="h-60 rounded-[20px]" />
      </div>
      <Skeleton className="h-52 rounded-[20px]" />
    </div>
  );
}

/** For someone who can look but not pay, on a page that's for paying. */
export function WhoCanPay({ billing }: { billing: BillingOverview }) {
  return (
    <p className="rounded-2xl bg-fill px-5 py-4 text-sm text-ink-2">
      {billing.canManage
        ? "You’re in a CentaHR support session, so only the company can pay or change its plan."
        : "Only an admin can pay or change the plan. Ask one of yours to open this page."}
    </p>
  );
}
