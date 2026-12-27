"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";

import { cn } from "@/lib/utils";
import { refreshPermissions } from "@/shared/auth/session-tokens";
import { BrandRing } from "@/shared/ui/brand-ring";
import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { DetailRow } from "@/shared/ui/detail-row";
import { CheckIcon, DownloadIcon, SpinnerIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { PANEL_CLASS } from "@/shared/ui/panel-meter";

import { BILLING_HOME, useConfirmPayment, useDownloadReceipt } from "../api";
import { CYCLES, day, naira } from "../format";
import { modulesBefore } from "../modules-before";
import { MODULES, extraModules, planBelow } from "../plans";
import type { BillingOverview, Payment } from "../types";
import { Steps, TWO_COLUMNS, TileRow, type Step } from "./parts";

/** Back from Paystack, or a transfer that has landed. */
export function PaidView({ billing, reference }: { billing: BillingOverview; reference: string | null }) {
  const { data: payment, isPending, refetch, stillWaiting, isFetching } = useConfirmPayment(reference);
  const queryClient = useQueryClient();
  const status = payment?.status;

  // The summary, the payments and what this person can open have all moved on.
  useEffect(() => {
    if (status !== "paid" && status !== "credited") return;
    void queryClient.invalidateQueries({
      predicate: ({ queryKey }) => queryKey[0] === "billing" && queryKey[1] !== "paid",
    });
    if (status === "paid") void refreshPermissions();
  }, [status, queryClient]);

  if (!reference) {
    return (
      <Message title="No payment to show">
        <p>Your payments and receipts are all on the billing page.</p>
        <BackToBilling />
      </Message>
    );
  }
  if (isPending) return <Checking />;
  if (!payment) return <LoadError message="We couldn’t check your payment." onRetry={() => refetch()} />;
  if (stillWaiting) return <StillWaiting payment={payment} checking={isFetching} onCheck={() => refetch()} />;
  if (payment.status === "paid") return <Done payment={payment} billing={billing} />;
  if (payment.status === "credited") return <Credited payment={payment} />;

  return (
    <Message title="That payment didn’t go through">
      <p>
        {payment.failureReason ? `The bank said “${payment.failureReason}”. ` : null}
        Your plan hasn’t changed. If money left your account, write to{" "}
        <a href={`mailto:${billing.contactEmail}`} className="font-semibold text-primary">
          {billing.contactEmail}
        </a>{" "}
        and mention {payment.reference}.
      </p>
      <BackToBilling label="Try again" />
    </Message>
  );
}

function BackToBilling({ label = "Go to billing" }: { label?: string }) {
  return (
    <Button asChild>
      <Link href={BILLING_HOME}>{label}</Link>
    </Button>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col items-start gap-4 rounded-[20px] border border-line-soft bg-white px-6 py-7 text-sm text-ink-2">
      <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">{title}</h1>
      {children}
    </section>
  );
}

function Checking() {
  return (
    <div role="status">
      <Message title="Checking your payment">
        <p className="flex items-center gap-2.5">
          <SpinnerIcon className="size-5 animate-spin text-primary" />
          This takes a few seconds.
        </p>
      </Message>
    </div>
  );
}

function StillWaiting({
  payment,
  checking,
  onCheck,
}: {
  payment: Payment;
  checking: boolean;
  onCheck: () => void;
}) {
  if (payment.method === "transfer") {
    return (
      <Message title="Your transfer hasn’t landed yet">
        <p>It usually takes a few minutes. We’ll email the receipt as soon as it does.</p>
        <Button asChild>
          <Link href={`${BILLING_HOME}/transfer/${encodeURIComponent(payment.reference)}`}>See where to pay</Link>
        </Button>
      </Message>
    );
  }
  return (
    <Message title="Waiting for the bank">
      <p>
        The bank hasn’t confirmed your payment of {naira(payment.amountNGN - payment.creditNGN)} yet. You can leave this
        page: we’ll email the receipt to {payment.receiptEmail ?? "you"} when it does, so please don’t pay twice.
      </p>
      <p>If you closed Paystack’s page before paying, nothing was taken and you can start again.</p>
      <div className="flex flex-wrap gap-2.5">
        <Button onClick={onCheck} isLoading={checking}>
          Check again
        </Button>
        <Button asChild variant="outline">
          <Link href={BILLING_HOME}>Go to billing</Link>
        </Button>
      </div>
    </Message>
  );
}

/** Money we hold for them: a card check, or a bill that changed while they paid. */
function Credited({ payment }: { payment: Payment }) {
  const amount = naira(payment.amountNGN - payment.creditNGN);
  if (payment.kind === "card") {
    return payment.failureReason ? (
      <Message title="We couldn’t save that card">
        <p>
          {payment.failureReason} The {amount} it took comes off your next bill. Try a different card, or pay by bank
          transfer.
        </p>
        <BackToBilling />
      </Message>
    ) : (
      <Message title="Your card is saved">
        <p>
          We’ll use {payment.paidWith ?? "it"} from now on. The {amount} it took to check it comes off your next bill.
        </p>
        <BackToBilling />
      </Message>
    );
  }
  return (
    <Message title={`We’ve kept your ${amount} as credit`}>
      <p>Your plan changed while you were paying, so this bill no longer fitted. The money comes off your next one.</p>
      <BackToBilling />
    </Message>
  );
}

function Done({ payment, billing }: { payment: Payment; billing: BillingOverview }) {
  const download = useDownloadReceipt();
  const plan = payment.planName ?? "your plan";
  const later = payment.startsOn && new Date(payment.startsOn) > new Date() ? payment.startsOn : null;
  const taken = payment.amountNGN - payment.creditNGN;
  const title = later
    ? `${plan} starts on ${day(later)}`
    : payment.kind === "renewal" && payment.periodEnd
      ? `${plan} is paid up to ${day(payment.periodEnd)}`
      : `You’re on ${plan}`;

  return (
    <>
      <section className={cn(PANEL_CLASS, "gap-6 text-cream")}>
        <BrandRing className="-bottom-[150px] -right-24 size-80 max-md:hidden" />
        <div className="relative flex flex-col gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-full bg-green-soft text-green-ink"
          >
            <CheckIcon className="size-6" strokeWidth={2.8} />
          </span>
          <h1 className="mt-1.5 font-display text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">
            {title}
          </h1>
          <p className="max-w-[520px] text-base">
            {taken ? `${naira(taken)} paid. ` : null}
            {payment.receiptEmail ? `The receipt is on its way to ${payment.receiptEmail}.` : null}
            {later ? " Nothing changes for your team until then." : null}
          </p>
        </div>
        <div className="relative flex flex-wrap gap-2.5">
          <Button asChild className="bg-cream text-panel shadow-none hover:bg-white">
            <Link href={BILLING_HOME}>Go to billing</Link>
          </Button>
          <Button
            variant="outline"
            className="border-cream/40 bg-transparent text-cream hover:bg-white/10"
            isLoading={download.isPending}
            onClick={() => download.mutate(payment)}
          >
            {download.isPending ? null : <DownloadIcon />}
            Download receipt
          </Button>
        </div>
      </section>

      <div className={TWO_COLUMNS}>
        {later ? null : <NowOpen payment={payment} billing={billing} />}
        <PaymentCard payment={payment} billing={billing} />
        {later ? <NextSteps payment={payment} billing={billing} from={later} /> : null}
      </div>
    </>
  );
}

/** What the new plan has that they didn't have before. */
function NowOpen({ payment, billing }: { payment: Payment; billing: BillingOverview }) {
  // Read once: the plan it's compared with has moved on by the next render.
  const [before] = useState(() => modulesBefore(payment.reference));
  const plan = billing.plans.find((p) => p.name === payment.planName);
  if (!plan || payment.kind === "renewal") return null;
  const opened = before
    ? extraModules(plan, null).filter((key) => !before.includes(key))
    : payment.kind === "change"
      ? extraModules(plan, planBelow(plan, billing.plans))
      : [];
  if (!opened.length) return null;
  return (
    <DashboardCard title="Now open" description="Your team sees these the next time they open CentaHR.">
      <ul className="flex flex-col gap-[18px] text-sm">
        {opened.map((key) => {
          const { start, icon } = MODULES[key];
          return (
            <TileRow key={key} icon={icon} name={start.name} text={start.text}>
              <Button asChild variant="outline" size="sm" className="max-sm:ml-[54px]">
                <Link href={start.href}>{start.label}</Link>
              </Button>
            </TileRow>
          );
        })}
      </ul>
    </DashboardCard>
  );
}

function PaymentCard({ payment, billing }: { payment: Payment; billing: BillingOverview }) {
  const { nextPayment } = billing;
  return (
    <DashboardCard title="Payment">
      <dl>
        <DetailRow label="Plan">
          {payment.planName}
          {payment.billingCycle ? `, ${CYCLES[payment.billingCycle].label.toLowerCase()}` : null}
        </DetailRow>
        {payment.periodEnd ? <DetailRow label="Paid up to">{day(payment.periodEnd)}</DetailRow> : null}
        <DetailRow label="Paid with">{payment.paidWith ?? "–"}</DetailRow>
        {payment.receiptNumber ? <DetailRow label="Receipt">{payment.receiptNumber}</DetailRow> : null}
        {nextPayment?.dueAt ? (
          <DetailRow label="Next payment">
            {day(nextPayment.dueAt)}, about {naira(nextPayment.toPayNGN)}
          </DetailRow>
        ) : null}
      </dl>
      {nextPayment ? (
        <p className="text-[13.5px] text-ink-2">We’ll email you the amount 7 days before.</p>
      ) : null}
    </DashboardCard>
  );
}

function NextSteps({ payment, billing, from }: { payment: Payment; billing: BillingOverview; from: string }) {
  const now = billing.plan?.name ?? "Pro";
  const plan = payment.planName ?? "Your plan";
  const steps: Step[] = [
    { state: "done", title: "Paid today", text: "There’s nothing else to do." },
    { state: "now", title: `Until ${day(from)}`, text: `Your free days carry on, with everything in ${now}.` },
    {
      state: "next",
      title: `${day(from)}: ${plan} starts`,
      text: now === plan ? "Everything stays as it is." : `Your team has what’s in ${plan} from then.`,
    },
  ];
  return (
    <DashboardCard title="What happens next">
      <Steps steps={steps} />
    </DashboardCard>
  );
}
