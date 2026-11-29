"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";

import { BILLING_LINK } from "../config/admin-nav";
import { isFullAdminRole } from "../config/app-nav";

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
 * The company's plan at the foot of the sidebar, for admins and HR who can
 * see billing: its name, where it stands, and a way to manage it.
 */
export function SidebarPlanCard() {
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
    <Link
      href={BILLING_LINK.href}
      className={cn(
        "flex shrink-0 flex-col gap-1 rounded-2xl bg-white/10 px-3.5 py-3 no-underline transition-colors hover:bg-white/15",
        focusRingOnPanel,
      )}
    >
      <span className="text-sm font-semibold text-cream">{data.plan.name} plan</span>
      <span className={cn("text-[13px]", warn ? "font-semibold text-cream" : "text-panel-ink")}>{standing(data)}</span>
      <span className="text-[13px] font-semibold text-cream underline underline-offset-[3px]">Manage plan</span>
    </Link>
  );
}
