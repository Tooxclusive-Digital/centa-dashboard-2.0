"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { BrandRing } from "@/shared/ui/brand-ring";
import { Button } from "@/shared/ui/button";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { ClockIcon, UsersIcon } from "@/shared/ui/icons";
import { PANEL_CLASS } from "@/shared/ui/panel-meter";

import { BILLING_HOME, usePlanOptions, useUsage } from "../api";
import { count, day, daysBetween, listWords, naira, people, weekday } from "../format";
import {
  MODULE_ORDER,
  MODULES,
  extraModules,
  modulesInUse,
  optionFor,
  planAbove,
  plansWith,
  planThatFits,
  plusVat,
  pricedPlans,
} from "../plans";
import type { BillingOverview, Plan, Usage } from "../types";
import { Big, TWO_COLUMNS, TileRow } from "./parts";

const creamButton = "border-cream bg-cream text-panel shadow-none hover:bg-white";

function ChooseAPlan() {
  return (
    <Button asChild className={creamButton}>
      <Link href={`${BILLING_HOME}/plans`}>Choose a plan</Link>
    </Button>
  );
}

/** On the free trial: how long is left, what they've used and what fits. */
export function TrialView({ billing }: { billing: BillingOverview }) {
  const ends = billing.trialEndsAt ?? billing.dueAt;
  const left = ends ? daysBetween(new Date(), ends) : 0;
  const over = !ends || new Date(ends) <= new Date();
  const total = ends && billing.trialStartedAt ? Math.max(1, daysBetween(billing.trialStartedAt, ends)) : null;

  return (
    <>
      <section aria-label="Your free trial" className={cn(PANEL_CLASS, "gap-7 text-cream")}>
        <BrandRing className="-bottom-[150px] -right-24 size-80 max-md:hidden" />
        <div className="relative flex flex-col gap-1.5">
          <h2 className="text-sm font-medium text-panel-ink">Your free trial</h2>
          <Big className="text-[40px] sm:text-[48px]">
            {over ? "Your trial has ended" : left === 1 ? "Last day" : `${count(left, "day")} left`}
          </Big>
          <p className="max-w-[500px] text-[15px]">
            {over
              ? `It ended${ends ? ` on ${weekday(ends)}` : ""}. Choose a plan and everything carries on from where you left it.`
              : `You have everything in ${billing.planName ?? "Pro"} until ${weekday(ends)}. Choose a plan before then and your team won’t notice a thing.`}
          </p>
        </div>
        {total && !over ? (
          <TrialDays total={total} used={Math.max(0, total - left)} from={billing.trialStartedAt} to={ends} />
        ) : null}
        {billing.canPay ? (
          <div className="relative flex flex-wrap items-center gap-x-3.5 gap-y-2">
            <ChooseAPlan />
            {over ? null : (
              <span className="text-sm text-panel-ink">
                Pay today and you still keep your {left === 1 ? "last day" : `${count(left, "day")}`}.
              </span>
            )}
          </div>
        ) : null}
      </section>

      {billing.canManage ? <WhatYouUsed billing={billing} /> : null}

      <DashboardCard title={over ? "Until you choose" : `If you don’t choose by ${day(ends)}`}>
        <p className="text-sm text-ink-2">
          Everyone can still sign in and see their records, but nothing can be added or changed until you pick a
          plan. Nothing is deleted.
        </p>
      </DashboardCard>
    </>
  );
}

/** One block a day, up to a month; a longer trial gets a plain bar. */
function TrialDays({
  total,
  used,
  from,
  to,
}: {
  total: number;
  used: number;
  from: string | null;
  to: string;
}) {
  return (
    <div className="relative flex max-w-[560px] flex-col gap-2">
      <div role="img" aria-label={`${used} of ${count(total, "day")} used`} className="flex gap-1">
        {total <= 31 ? (
          Array.from({ length: total }, (_, i) => (
            <span key={i} className={cn("h-3 flex-1 rounded", i < used ? "bg-coral" : "bg-white/16")} />
          ))
        ) : (
          <span className="h-3 flex-1 overflow-hidden rounded bg-white/16">
            <span className="block h-3 bg-coral" style={{ width: `${(used / total) * 100}%` }} />
          </span>
        )}
      </div>
      <div className="flex justify-between text-[12.5px] text-panel-ink">
        <span>{from ? `Started ${day(from)}` : null}</span>
        <span>Ends {day(to)}</span>
      </div>
    </div>
  );
}

function WhatYouUsed({ billing }: { billing: BillingOverview }) {
  const { data: usage, isPending } = useUsage(true);
  if (isPending) {
    return (
      <div className={TWO_COLUMNS}>
        <Skeleton className="h-80 rounded-[20px]" />
        <Skeleton className="h-80 rounded-[20px]" />
      </div>
    );
  }
  // Helpful, not needed: without it they still choose a plan.
  if (!usage) return null;
  const fits = planThatFits(billing.plans, usage);
  return (
    <div className={cn(TWO_COLUMNS, "items-stretch")}>
      <UsedCard plans={billing.plans} usage={usage} />
      {fits ? <FitsCard billing={billing} plan={fits} anyUsed={modulesInUse(usage).length > 0} /> : null}
    </div>
  );
}

function UsedCard({ plans, usage }: { plans: Plan[]; usage: Usage }) {
  const inEveryPlan = [
    {
      icon: UsersIcon,
      name: "Staff records",
      text: `${people(usage.people)} added`,
      plans: "Every plan",
    },
    {
      icon: ClockIcon,
      name: "Leave",
      text: usage.leave.requests
        ? `${count(usage.leave.requests, "request")}, ${usage.leave.approved} approved`
        : "Not used yet",
      plans: "Every plan",
    },
  ];
  const rest = MODULE_ORDER.map((key) => ({
    icon: MODULES[key].icon,
    name: MODULES[key].name,
    text: MODULES[key].used(usage) ?? "Not used yet",
    plans: plansWith(plans, key),
  }));
  return (
    <DashboardCard title="What your team has used">
      <ul className="flex flex-col text-sm">
        {[...inEveryPlan, ...rest].map((row) => (
          <TileRow
            key={row.name}
            icon={row.icon}
            name={row.name}
            text={row.text}
            className="border-t border-line-faint py-3 first:border-t-0 first:pt-0 last:pb-0"
          >
            <span className="text-[13.5px] font-semibold text-ink-2 max-sm:pl-[54px]">{row.plans}</span>
          </TileRow>
        ))}
      </ul>
    </DashboardCard>
  );
}

function FitsCard({ billing, plan, anyUsed }: { billing: BillingOverview; plan: Plan; anyUsed: boolean }) {
  const { data: options } = usePlanOptions();
  const above = planAbove(plan, billing.plans);
  const price = (key: string, cycle: "monthly" | "annual") => optionFor(options, key, cycle)?.priceNGN ?? null;
  const month = price(plan.key, "monthly");
  const year = price(plan.key, "annual");
  const aboveMonth = above ? price(above.key, "monthly") : null;
  const only = pricedPlans(billing.plans).length < 2;

  return (
    <DashboardCard title={anyUsed ? `${plan.name} covers all of it` : `${plan.name} is enough so far`}>
      {month !== null ? (
        <div className="flex flex-col gap-0.5">
          <Big className="text-[40px]">{naira(month)}</Big>
          <span className="font-medium text-ink">
            a month for {people(billing.activeEmployees)}
            {plusVat(billing.vatPercent)}
          </span>
          {year !== null ? (
            <span className="text-[13px] text-ink-3">or {naira(year)} a year, with two months free</span>
          ) : null}
        </div>
      ) : (
        <Skeleton className="h-20" />
      )}
      {above && aboveMonth !== null ? (
        <p className="text-sm text-ink-2">
          If you’ll need {listWords(extraModules(above, plan).map((key) => MODULES[key].word))} soon, {above.name} is{" "}
          {naira(aboveMonth)} a month.
        </p>
      ) : null}
      {billing.canPay ? (
        <div className="mt-auto flex flex-col gap-2.5">
          <Button asChild>
            <Link href={`${BILLING_HOME}/checkout?plan=${plan.key}&cycle=monthly`}>Choose {plan.name}</Link>
          </Button>
          {only ? null : (
            <Button asChild variant="outline">
              <Link href={`${BILLING_HOME}/plans`}>Compare all plans</Link>
            </Button>
          )}
        </div>
      ) : null}
    </DashboardCard>
  );
}

/** A plan that was cancelled, or a company that never had one. */
export function EndedView({ billing }: { billing: BillingOverview }) {
  return (
    <section aria-label="No plan" className={cn(PANEL_CLASS, "gap-6 text-cream")}>
      <BrandRing className="-bottom-[150px] -right-24 size-80 max-md:hidden" />
      <div className="relative flex flex-col gap-1.5">
        <Big className="text-[36px] sm:text-[40px]">{billing.plan ? "Your plan has ended" : "No plan yet"}</Big>
        <p className="max-w-[500px] text-[15px]">
          {billing.readOnly
            ? "Everyone can still sign in and see their records, but nothing can be changed until you choose a plan. Nothing is deleted."
            : "Choose a plan and everything carries on from where you left it."}
        </p>
      </div>
      {billing.canPay ? (
        <div className="relative">
          <ChooseAPlan />
        </div>
      ) : null}
    </section>
  );
}
