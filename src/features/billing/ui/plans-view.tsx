"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { FilterPills } from "@/shared/ui/filter-pills";
import { CheckIcon, MinusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { BILLING_HOME, useChangePlan, usePlanOptions, useUsage } from "../api";
import { CYCLES, day, naira, people } from "../format";
import {
  MODULE_ORDER,
  MODULES,
  agreedPlan,
  extraModules,
  has,
  modulesInUse,
  optionFor,
  planBelow,
  planLines,
  planThatFits,
  plusVat,
  pricedPlans,
} from "../plans";
import type { BillingCycle, BillingOverview, Plan, PlanOption, PlanOptions, Usage } from "../types";
import { WhoCanPay } from "./billing-shell";
import { Big, Note, Tag, TickList } from "./parts";

/** Every plan with its price for this company, and what choosing it does today. */
export function PlansView({ billing }: { billing: BillingOverview }) {
  const { data: options, isPending, refetch } = usePlanOptions();
  const { data: usage } = useUsage(billing.canManage);
  const [picked, setPicked] = useState<BillingCycle | null>(null);

  const plans = pricedPlans(billing.plans);
  const agreed = agreedPlan(billing.plans);
  // Monthly and yearly, and whatever they're on already.
  const cycles = [...new Set(options?.options.map((o) => o.billingCycle) ?? [])].sort(
    (a, b) => CYCLES[a].months - CYCLES[b].months,
  );
  const cycle = picked ?? options?.billingCycle ?? "monthly";

  return (
    <>
      <PageHeader title="Choose a plan" />
      {billing.canPay ? null : <WhoCanPay billing={billing} />}

      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <p className="text-[15px] text-ink">
          Prices for <strong className="font-semibold">{people(billing.activeEmployees)}</strong>. We count your staff
          each time a bill is due{billing.vatPercent ? `, and add ${billing.vatPercent}% VAT` : ""}.
        </p>
        {cycles.length > 1 ? (
          <FilterPills
            label="How often you pay"
            value={cycle}
            onChange={setPicked}
            options={cycles.map((value) => ({
              value,
              label: value === "annual" ? "Yearly, two months free" : CYCLES[value].label,
            }))}
          />
        ) : null}
      </div>

      {isPending ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {plans.map((plan) => (
            <Skeleton key={plan.key} className="h-[480px] rounded-[20px]" />
          ))}
        </div>
      ) : !options ? (
        <LoadError message="The plans didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard key={plan.key} plan={plan} billing={billing} options={options} usage={usage} cycle={cycle} />
          ))}
        </div>
      )}

      {agreed ? <AgreedPlan plan={agreed} billing={billing} below={plans[plans.length - 1]} /> : null}
      <ComparePlans plans={plans} theirs={billing.paidPlan ?? billing.plan} />
    </>
  );
}

type CardProps = {
  plan: Plan;
  billing: BillingOverview;
  options: PlanOptions;
  usage: Usage | undefined;
  cycle: BillingCycle;
};

function PlanCard({ plan, billing, options, usage, cycle }: CardProps) {
  const option = optionFor(options, plan.key, cycle);
  const onTrial = billing.status === "trialing";
  const theirs = onTrial ? null : (billing.paidPlan ?? billing.plan);
  const isTheirs = theirs?.key === plan.key;
  const below = planBelow(plan, billing.plans);
  const month = optionFor(options, plan.key, "monthly")?.priceNGN ?? null;
  const headingId = `plan-${plan.key}`;

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "flex min-w-0 flex-col gap-[18px] rounded-[20px] border-2 bg-white p-[22px]",
        isTheirs ? "border-primary" : "border-line-soft",
      )}
    >
      <div className="flex min-h-7 items-center justify-between gap-3">
        <h2 id={headingId} className="font-display text-[22px] font-semibold tracking-[-0.02em] text-ink">
          {plan.name}
        </h2>
        {isTheirs ? <Tag tone="teal">Your plan</Tag> : null}
      </div>

      {option?.priceNGN != null ? (
        <div className="flex flex-col gap-0.5">
          <Big className="text-[38px]">{naira(option.priceNGN)}</Big>
          <span className="font-medium text-ink">
            {CYCLES[cycle].per} for {people(options.people)}
            {plusVat(billing.vatPercent)}
          </span>
          <span className="text-[13px] text-ink-3">
            {cycle === "annual" && month !== null
              ? `Works out at ${naira(option.priceNGN / 12)} a month. You keep ${naira(month * 2)}.`
              : eachLine(plan, options.people)}
          </span>
        </div>
      ) : null}

      {option && billing.canPay ? (
        <PlanAction plan={plan} option={option} billing={billing} theirs={theirs} />
      ) : null}

      <div className="flex flex-col gap-3 border-t border-line-faint pt-[18px]">
        <h3 className="text-sm font-semibold text-ink">
          {below ? `Everything in ${below.name}, plus` : "In every plan"}
        </h3>
        <TickList items={planLines(plan, below)} />
      </div>

      <FitNote plan={plan} plans={billing.plans} usage={usage} theirs={theirs} />
    </section>
  );
}

function eachLine(plan: Plan, headcount: number) {
  const each = plan.pricePerEmployeeNGN ?? 0;
  return (plan.minimumMonthlyNGN ?? 0) > each * headcount
    ? `The plan’s minimum. ${naira(each)} each once you grow.`
    : `${naira(each)} for each person a month`;
}

/** The button, and a line on what it costs today and when it starts. */
function PlanAction({
  plan,
  option,
  billing,
  theirs,
}: {
  plan: Plan;
  option: PlanOption;
  billing: BillingOverview;
  theirs: Plan | null;
}) {
  const change = useChangePlan();
  const { billingCycle } = option;
  const cycle = CYCLES[billingCycle];
  const isTheirs = theirs?.key === plan.key;
  const to = `plan=${plan.key}&cycle=${billingCycle}`;

  if (option.action === "current") {
    return (
      <Action text={billing.dueAt ? `Next payment on ${day(billing.dueAt)}.` : ""}>
        <span className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary-soft text-[14.5px] font-semibold text-primary">
          <CheckIcon className="size-[17px]" strokeWidth={2.2} />
          Your plan now
        </span>
      </Action>
    );
  }

  if (option.action === "ask") {
    return (
      <Action text={option.why}>
        <Button asChild variant="outline">
          <a href={`mailto:${billing.contactEmail}?subject=${encodeURIComponent(`Changing to ${plan.name}`)}`}>
            Write to us
          </a>
        </Button>
      </Action>
    );
  }

  if (option.action === "later") {
    const { change: coming } = billing;
    if (coming?.planName === plan.name && coming.billingCycleLabel === cycle.label) {
      return (
        <Action text="You can still change your mind on the billing page.">
          <span className="flex min-h-11 items-center justify-center rounded-xl bg-warning-soft px-3 text-center text-[14.5px] font-semibold text-warning-ink">
            Starts on {day(coming.from)}
          </span>
        </Action>
      );
    }
    const text = `Nothing to pay today. It starts on ${day(option.from)}.`;
    if (!isTheirs) {
      return (
        <Action text={text}>
          <Button asChild variant="outline">
            <Link href={`${BILLING_HOME}/move-down?${to}`}>Move down to {plan.name}</Link>
          </Button>
        </Action>
      );
    }
    return (
      <Action text={text}>
        <ConfirmDialog
          title={`Pay ${cycle.adverb} from ${day(option.from)}?`}
          description={`You stay on ${plan.name}. Your next bill will be ${option.nextNGN === null ? "worked out then" : `about ${naira(option.nextNGN)}, for the people you have then`}.`}
          confirmLabel={`Pay ${cycle.adverb}`}
          destructive={false}
          onConfirm={async () => {
            await change.mutateAsync({ planKey: plan.key, billingCycle });
            toast.success(`You’ll pay ${cycle.adverb} from ${day(option.from)}`);
          }}
          trigger={<Button variant="outline">Switch to {cycle.label.toLowerCase()}</Button>}
        />
      </Action>
    );
  }

  const label = isTheirs
    ? billing.billingCycle === billingCycle
      ? `Pay for ${plan.name}`
      : `Switch to ${cycle.label.toLowerCase()}`
    : !theirs || theirs.rank > plan.rank
      ? `Choose ${plan.name}`
      : `Move to ${plan.name}`;
  return (
    <Action text={todayLine(option)}>
      <Button asChild>
        <Link href={`${BILLING_HOME}/checkout?${to}`}>{label}</Link>
      </Button>
    </Action>
  );
}

function todayLine(option: Extract<PlanOption, { action: "pay" }>) {
  const today = option.toPayNGN ? `${naira(option.toPayNGN)} today.` : "Nothing to pay today.";
  if (option.startsOn) {
    return `${today} It starts on ${day(option.startsOn)}, when your free days end.`;
  }
  return option.billingCycle === "monthly" && option.nextNGN !== null
    ? `${today} Then ${naira(option.nextNGN)} a month from ${day(option.paidTo)}.`
    : `${today} That pays for everything up to ${day(option.paidTo)}.`;
}

function Action({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      {children}
      <p className="text-[13px] text-ink-2 lg:min-h-10">{text}</p>
    </div>
  );
}

/** Whether the plan has what they already use. */
function FitNote({
  plan,
  plans,
  usage,
  theirs,
}: {
  plan: Plan;
  plans: Plan[];
  usage: Usage | undefined;
  theirs: Plan | null;
}) {
  if (!usage) return null;
  const used = modulesInUse(usage);
  const missing = used.filter((key) => !has(plan, key));
  if (missing.length) {
    return (
      <Note tone="warn" className="mt-auto">
        {MODULES[missing[0]].usedSentence(usage)} {plan.name} doesn’t have {missing.length > 1 ? "that, or " : "it"}
        {missing.length > 1
          ? missing
              .slice(1)
              .map((key) => MODULES[key].word)
              .join(" or ")
          : null}
        .
      </Note>
    );
  }
  if (theirs && plan.rank > theirs.rank && extraModules(plan, theirs).length) {
    return (
      <Note tone="grey" className="mt-auto">
        The new parts open as soon as you’ve paid.
      </Note>
    );
  }
  // Said of the smallest plan that does, and of the one they're on.
  const fits = planThatFits(plans, usage)?.key === plan.key || theirs?.key === plan.key;
  if (!used.length || !fits) return null;
  return (
    <Note tone="good" className="mt-auto">
      Covers everything your team uses today.
    </Note>
  );
}

function AgreedPlan({ plan, billing, below }: { plan: Plan; billing: BillingOverview; below: Plan | undefined }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] bg-panel px-6 py-5 text-cream">
      <div className="min-w-0">
        <h2 className="font-display text-xl font-semibold tracking-[-0.02em]">{plan.name}</h2>
        <p className="mt-0.5 text-sm text-panel-ink">
          {below ? `Everything in ${below.name}, at` : "Everything, at"} a price we agree with you. Pay by invoice and
          bank transfer.
        </p>
      </div>
      <Button asChild className="bg-cream text-panel shadow-none hover:bg-white">
        <a href={`mailto:${billing.contactEmail}?subject=${encodeURIComponent(`${plan.name} plan`)}`}>Talk to us</a>
      </Button>
    </section>
  );
}

const CORE_ROWS = [
  "Staff records, onboarding and documents",
  "Attendance, leave and rotas",
  "Courses, feed, shoutouts and chat",
  "Phone app and reports",
];

function ComparePlans({ plans, theirs }: { plans: Plan[]; theirs: Plan | null }) {
  const rows = [
    ...CORE_ROWS.map((label) => ({ label, included: () => true })),
    ...MODULE_ORDER.flatMap((key) =>
      MODULES[key].features.map((label) => ({ label, included: (plan: Plan) => has(plan, key) })),
    ),
  ];
  return (
    <DashboardCard title="Compare the plans">
      <div className="-mx-1 overflow-x-auto px-1">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="text-left text-[13px] text-ink-2">
              <th scope="col" className="w-[46%] pb-3 font-semibold">
                What you get
              </th>
              {plans.map((plan) => (
                <th
                  key={plan.key}
                  scope="col"
                  className={cn("pb-3 text-center font-semibold", plan.key === theirs?.key && "text-primary")}
                >
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-t border-line-faint">
                <th scope="row" className="py-3 pr-3 text-left font-normal text-ink">
                  {row.label}
                </th>
                {plans.map((plan) => (
                  <td key={plan.key} className="py-3 text-center">
                    {row.included(plan) ? (
                      <CheckIcon role="img" aria-label="Included" className="inline size-[18px] text-primary" strokeWidth={2.4} />
                    ) : (
                      <MinusIcon role="img" aria-label="Not included" className="inline size-[18px] text-ink-4" />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardCard>
  );
}
