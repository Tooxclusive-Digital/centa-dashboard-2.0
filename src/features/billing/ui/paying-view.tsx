"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

import { BrandRing } from "@/shared/ui/brand-ring";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { CardLink, DashboardCard } from "@/shared/ui/dashboard-card";
import { DetailRow } from "@/shared/ui/detail-row";
import { CheckIcon } from "@/shared/ui/icons";
import { PANEL_CLASS, PanelBar } from "@/shared/ui/panel-meter";
import { StatusBadge } from "@/shared/ui/status-badge";
import { cn } from "@/lib/utils";

import { BILLING_HOME, useCancelChange } from "../api";
import { CYCLES, day, fromNow, listWords, naira, percentGone, weekday } from "../format";
import { MODULES, extraModules, planAbove, priceLine } from "../plans";
import type { BillingOverview, Plan } from "../types";
import { HowYouPay } from "./how-you-pay";
import { Big, Note, TextButton, TickList } from "./parts";

/** A paid plan with nothing overdue: when the next bill is, and for how much. */
export function PayingView({ billing }: { billing: BillingOverview }) {
  return (
    <>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr]">
        <NextPaymentPanel billing={billing} />
        <PlanCard billing={billing} />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <BillCard billing={billing} />
        <HowYouPay billing={billing} />
      </div>
    </>
  );
}

function NextPaymentPanel({ billing }: { billing: BillingOverview }) {
  const { nextPayment, currentPeriodStart, dueAt, daysUntilDue, card, autoPay, freeUntil } = billing;
  const start = currentPeriodStart ? new Date(currentPeriodStart) : null;
  const end = dueAt ? new Date(dueAt) : null;
  // A period paid for in the trial hasn't started yet.
  const running = start && end && start <= new Date() ? { start, end } : null;

  return (
    <section aria-label="Next payment" className={cn(PANEL_CLASS, "gap-7 text-cream")}>
      <BrandRing className="-bottom-[150px] -right-24 size-80 max-md:hidden" />
      <div className="relative flex flex-col gap-1.5">
        <h2 className="text-sm font-medium text-panel-ink">Next payment</h2>
        <Big className="text-[40px] sm:text-[48px]">
          {nextPayment ? naira(nextPayment.toPayNGN) : "Agreed with you"}
        </Big>
        {dueAt ? (
          <p className="text-[15px]">
            {weekday(dueAt)}
            {daysUntilDue !== null ? `, ${fromNow(daysUntilDue)}` : null}
          </p>
        ) : null}
      </div>

      <div className="relative flex max-w-[420px] flex-col gap-3.5">
        {running ? (
          <div className="flex flex-col gap-2">
            <PanelBar label="This paid period so far" percent={percentGone(running.start, running.end)} />
            <div className="flex justify-between gap-3 text-[12.5px] text-panel-ink">
              <span>Paid from {day(running.start)}</span>
              <span>Due {day(running.end)}</span>
            </div>
          </div>
        ) : freeUntil && start ? (
          <p className="text-sm text-panel-ink">
            Your free days run until {day(freeUntil)}. The time you’ve paid for starts then.
          </p>
        ) : null}
        {card && autoPay ? (
          <p className="flex items-center gap-2 text-sm">
            <CheckIcon className="size-[17px] text-panel-ink" strokeWidth={2.4} />
            We’ll charge {card.label} for you
          </p>
        ) : (
          <p className="text-sm">We’ll email you 7 days before, with the amount and how to pay.</p>
        )}
      </div>
    </section>
  );
}

function PlanCard({ billing }: { billing: BillingOverview }) {
  const { plan, paidPlan, plans, activeEmployees, billingCycle, amountIsAgreed, change, freeUntil } = billing;
  // While free days last they have the trial's plan, and have paid for theirs.
  const theirs = paidPlan ?? plan;
  if (!theirs) return null;
  const above = amountIsAgreed ? null : planAbove(theirs, plans);
  const waitsForFreeDays = freeUntil && plan && plan.key !== theirs.key;

  return (
    <DashboardCard
      title="Your plan"
      action={
        <StatusBadge status={waitsForFreeDays ? "upcoming" : "active"} label={waitsForFreeDays ? "Paid" : "Active"} />
      }
    >
      <div className="flex flex-col gap-1">
        <Big className="text-[32px]">{theirs.name}</Big>
        <p className="text-sm text-ink-2">
          {amountIsAgreed ? "A price agreed with you" : priceLine(theirs, activeEmployees, billing.vatPercent)}
          {billingCycle ? `, paid ${CYCLES[billingCycle].adverb}` : null}
        </p>
      </div>
      <TickList items={inShort(theirs)} />
      {waitsForFreeDays ? (
        <Note tone="teal">
          You have everything in {plan.name} until {day(freeUntil)}. {theirs.name} starts then.
        </Note>
      ) : null}
      {change ? <ComingChange billing={billing} theirs={theirs} /> : null}
      {above && !change ? (
        <p className="mt-auto border-t border-line-faint pt-4 text-sm text-ink-2">
          {above.name} adds {listWords(extraModules(above, theirs).map((key) => MODULES[key].word))}.{" "}
          <CardLink href={`${BILLING_HOME}/plans`}>See {above.name}</CardLink>
        </p>
      ) : null}
    </DashboardCard>
  );
}

/** The plan in two lines: what everyone gets, and what it adds. */
function inShort(plan: Plan) {
  const added = extraModules(plan, null).map((key) =>
    key === "payroll" ? "payroll, salary advances" : MODULES[key].word,
  );
  const line = listWords(added.join(", ").split(", "));
  return [
    "Staff, time, leave, courses, chat and the phone app",
    ...(added.length ? [`${line.charAt(0).toUpperCase()}${line.slice(1)}`] : []),
  ];
}

function ComingChange({ billing, theirs }: { billing: BillingOverview; theirs: Plan }) {
  const cancel = useCancelChange();
  const { change } = billing;
  if (!change) return null;
  const samePlan = change.planName === theirs.name;
  return (
    <Note tone="warn" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p>
        {samePlan
          ? `You change to paying ${change.billingCycleLabel.toLowerCase()} on ${day(change.from)}.`
          : `You move down to ${change.planName} on ${day(change.from)}.`}
      </p>
      {billing.canPay ? (
        <ConfirmDialog
          title={samePlan ? "Keep paying the way you do now?" : `Stay on ${theirs.name}?`}
          description={
            samePlan
              ? "Your next bill will be for the same length of time as this one."
              : `Nothing closes on ${day(change.from)}, and your next bill will be for ${theirs.name}.`
          }
          confirmLabel={samePlan ? "Keep it as it is" : `Stay on ${theirs.name}`}
          cancelLabel="Not now"
          destructive={false}
          onConfirm={async () => {
            await cancel.mutateAsync();
            toast.success(samePlan ? "Nothing will change" : `You’re staying on ${theirs.name}`);
          }}
          trigger={
            <TextButton className="text-warning-ink underline hover:text-warning-ink">
              {samePlan ? "Keep it as it is" : `Stay on ${theirs.name}`}
            </TextButton>
          }
        />
      ) : null}
    </Note>
  );
}

function BillCard({ billing }: { billing: BillingOverview }) {
  const { data: session } = useSession();
  const { nextPayment, plans, people, activeEmployees, amountIsAgreed, change, canPay, paidPlan } = billing;
  const canSeeStaff = (session?.permissions ?? []).includes("employees.manage");
  const plan = plans.find((p) => p.name === nextPayment?.planName) ?? paidPlan;
  const cycle = nextPayment ? CYCLES[nextPayment.billingCycle] : null;
  const each = plan?.pricePerEmployeeNGN ?? 0;
  const minimum = plan?.minimumMonthlyNGN ?? 0;
  const month = Math.max(each * activeEmployees, minimum);
  const vat = nextPayment?.lines.find((line) => line.vat);
  const breakdown = [
    [people.active, "active"],
    [people.probation, "on probation"],
    [people.onLeave, "on leave"],
  ].filter(([n]) => n);

  return (
    <DashboardCard
      title="How your bill is worked out"
      description="We count again on the day each bill is due."
      action={canSeeStaff ? <CardLink href="/dashboard/employees">See who’s counted</CardLink> : null}
    >
      <dl>
        <DetailRow label="People counted">
          {activeEmployees}
          {breakdown.length > 1 ? (
            <span className="block text-[13px] font-normal text-ink-3">
              {breakdown.map(([n, label]) => `${n} ${label}`).join(", ")}
            </span>
          ) : null}
        </DetailRow>
        {amountIsAgreed || !nextPayment || !cycle ? (
          <DetailRow label="Price">Agreed with you</DetailRow>
        ) : (
          <>
            <DetailRow label={minimum > each * activeEmployees ? "The plan’s minimum" : "Price for each"}>
              {naira(minimum > each * activeEmployees ? minimum : each)} a month
              {minimum > each * activeEmployees ? (
                <span className="block text-[13px] font-normal text-ink-3">{naira(each)} each once you grow</span>
              ) : null}
            </DetailRow>
            {cycle.months > 1 ? (
              <DetailRow label="Months">
                {nextPayment.billingCycle === "annual" ? "12 for the price of 10" : cycle.months}
              </DetailRow>
            ) : null}
          </>
        )}
        {vat ? <DetailRow label={`VAT (${billing.vatPercent}%)`}>{naira(vat.amount)}</DetailRow> : null}
        {nextPayment?.creditNGN ? (
          <DetailRow label="Credit on your account">{naira(-nextPayment.creditNGN)}</DetailRow>
        ) : null}
        {nextPayment ? (
          <DetailRow label="Total">
            <span className="font-display text-xl font-semibold tracking-[-0.02em]">
              {naira(nextPayment.toPayNGN)}
            </span>
          </DetailRow>
        ) : null}
      </dl>
      {canPay && plan && nextPayment?.billingCycle === "monthly" && !amountIsAgreed && !change ? (
        <Note tone="warn" className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
          <p>
            <strong className="font-semibold">Pay yearly and keep {naira(month * 2)}.</strong> You get two months
            free.
          </p>
          <Link
            href={`${BILLING_HOME}/checkout?plan=${plan.key}&cycle=annual`}
            className="font-semibold text-warning-ink underline underline-offset-[3px] hover:text-warning-ink"
          >
            Switch to yearly
          </Link>
        </Note>
      ) : null}
      {billing.creditNGN > (nextPayment?.creditNGN ?? 0) ? (
        <p className="text-[13px] text-ink-3">
          You have {naira(billing.creditNGN)} of credit in all. It comes off your bills until it’s used.
        </p>
      ) : null}
    </DashboardCard>
  );
}
