"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { BILLING_LINK } from "@/features/app-shell/config/admin-nav";
import { isFullAdminRole } from "@/features/app-shell/config/app-nav";
import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { WalletIcon } from "@/shared/ui/icons";

/** The part of GET /api/billing the card needs. */
type PlanSummary = {
  plan: { name: string } | null;
  status: "trialing" | "active" | "past_due" | "cancelled" | null;
  activeEmployees: number;
  daysUntilDue: number | null;
};

const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);

/** One line on where the account stands: a trial ending, a payment due, or its size. */
function standing(data: PlanSummary) {
  const left = data.daysUntilDue;
  if (data.status === "past_due") return "Payment overdue";
  if (data.status === "cancelled") return "Cancelled";
  if (data.status === "trialing" && left !== null) return left > 0 ? `Trial, ${days(left)} left` : "Trial ends today";
  if (left !== null && left >= 0 && left <= 7) return left ? `Renews in ${days(left)}` : "Renews today";
  return data.activeEmployees === 1 ? "1 active employee" : `${data.activeEmployees} active employees`;
}

/**
 * The company's plan at the top of Settings, for admins and HR who can see
 * billing: its name, where it stands, and a way to manage it.
 */
export function PlanCard() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const permissions = (session?.permissions ?? []) as string[];
  const canSee = isFullAdminRole(session?.user?.role) && permissions.includes("billing.read");

  // Same key as the billing page, so they share one request.
  const { data } = useQuery<PlanSummary>({
    queryKey: ["billing", "summary"],
    enabled: canSee && Boolean(session?.backendTokens?.accessToken),
    staleTime: 10 * 60 * 1000,
    queryFn: async () => (await axios.get("/api/billing")).data.data,
  });
  if (!canSee || !data?.plan) return null;

  const warn = data.status === "past_due" || data.status === "cancelled";
  return (
    <section
      aria-label="Your plan"
      className="flex flex-wrap items-center gap-4 rounded-[20px] border border-line-soft bg-white p-5"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <WalletIcon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold text-ink">{data.plan.name} plan</p>
        <p className={cn("mt-0.5 text-sm", warn ? "font-semibold text-danger-ink" : "text-ink-2")}>
          {standing(data)}
        </p>
      </div>
      <Button variant={warn ? "default" : "outline"} asChild>
        <Link href={BILLING_LINK.href}>Manage plan</Link>
      </Button>
    </section>
  );
}
