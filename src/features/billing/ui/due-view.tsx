"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { DetailRow } from "@/shared/ui/detail-row";

import { BILLING_HOME, usePayNow } from "../api";
import { CYCLES, day, naira, weekday } from "../format";
import type { BillingOverview } from "../types";
import { Big, Steps, TWO_COLUMNS, type Step } from "./parts";

const TRY_NAMES = ["first try", "second try", "last try"];

/** A bill that's due: what the bank said, how to pay it and what happens next. */
export function DueView({ billing }: { billing: BillingOverview }) {
  const { nextPayment, declined, readOnly, lastDay, dueAt, activeEmployees, contactEmail } = billing;
  const stillWorks = !readOnly && lastDay && new Date(lastDay) > new Date();
  const vat = nextPayment?.lines.find((line) => line.vat);

  return (
    <>
      <section
        role="alert"
        className="flex flex-wrap items-center justify-between gap-6 rounded-[20px] border border-danger-line bg-danger-soft px-6 py-6 sm:px-7"
      >
        <div className="flex min-w-0 flex-1 basis-80 flex-col gap-1.5">
          <h2 className="text-sm font-semibold text-danger-ink">
            {declined ? "Your payment didn’t go through" : readOnly ? "Your account is read-only" : "Your payment is due"}
          </h2>
          <Big className="text-danger-ink sm:text-[40px]">
            {nextPayment ? `${naira(nextPayment.toPayNGN)} to pay` : "Time to renew"}
          </Big>
          <p className="text-[15px] text-ink">
            {declined
              ? `The bank turned down ${declined.card ?? "your card"}${declined.reason ? ` and said “${declined.reason}”` : ""}. `
              : dueAt
                ? `It was due on ${weekday(dueAt)}. `
                : null}
            {readOnly
              ? "Everyone can still see their records, but nothing can be changed until it’s paid."
              : stillWorks
                ? `Everything still works until ${weekday(lastDay)}.`
                : null}
          </p>
          {nextPayment ? null : (
            <p className="text-sm text-ink-2">Your price was agreed with you, so write to {contactEmail} to pay.</p>
          )}
        </div>
        {billing.canPay && nextPayment ? <WaysToPay billing={billing} toPay={nextPayment.toPayNGN} /> : null}
      </section>

      {nextPayment ? (
        <div className={TWO_COLUMNS}>
          <DashboardCard title="What happens next">
            <Steps steps={whatHappens(billing)} />
          </DashboardCard>
          <DashboardCard title="This bill">
            <dl>
              <DetailRow label="Plan">
                {nextPayment.planName}, {CYCLES[nextPayment.billingCycle].label.toLowerCase()}
              </DetailRow>
              <DetailRow label="People counted">{activeEmployees}</DetailRow>
              <DetailRow label="Covers">
                {day(nextPayment.covers.from)} to {day(nextPayment.covers.to)}
              </DetailRow>
              {vat ? (
                <DetailRow label="VAT">
                  {naira(vat.amount)}
                  <span className="block text-[13px] font-normal text-ink-3">{vat.note}</span>
                </DetailRow>
              ) : null}
              {nextPayment.creditNGN ? (
                <DetailRow label="Credit on your account">{naira(-nextPayment.creditNGN)}</DetailRow>
              ) : null}
              <DetailRow label="To pay">
                <span className="font-semibold">{naira(nextPayment.toPayNGN)}</span>
              </DetailRow>
            </dl>
            <p className="text-[13.5px] text-ink-2">Paying late doesn’t cost extra.</p>
          </DashboardCard>
        </div>
      ) : null}
    </>
  );
}

function WaysToPay({ billing, toPay }: { billing: BillingOverview; toPay: number }) {
  const router = useRouter();
  const payNow = usePayNow();
  const { card, online } = billing;
  const checkout = `${BILLING_HOME}/checkout?renew=1`;

  const pay = async () => {
    const payment = await payNow.mutateAsync().catch(() => null);
    // Turned down again: this page now says why.
    if (payment && payment.status !== "failed") {
      router.push(`${BILLING_HOME}/paid?reference=${encodeURIComponent(payment.reference)}`);
    }
  };

  return (
    <div className="flex w-full flex-col gap-2.5 sm:w-60">
      {card && online ? (
        <Button variant="destructive" size="lg" onClick={pay} isLoading={payNow.isPending}>
          Pay {naira(toPay)} now
        </Button>
      ) : null}
      {online ? (
        <Button asChild variant={card ? "outline" : "destructive"} size={card ? "default" : "lg"}>
          <Link href={`${checkout}&with=card`}>{card ? "Use another card" : `Pay ${naira(toPay)} by card`}</Link>
        </Button>
      ) : null}
      <Button asChild variant={online ? "outline" : "destructive"} size={online ? "default" : "lg"}>
        <Link href={`${checkout}&with=transfer`}>Pay by bank transfer</Link>
      </Button>
    </div>
  );
}

function whatHappens({ declined, dueAt, lastDay, readOnly, billing }: BillingOverview): Step[] {
  const steps: Step[] = [];
  if (declined) {
    declined.triedAt.forEach((at, i) =>
      steps.push({
        state: "bad",
        title: `${day(at)}: ${TRY_NAMES[i] ?? "another try"}`,
        text: billing.email ? `Declined by the bank. We emailed ${billing.email}.` : "Declined by the bank.",
      }),
    );
    declined.nextTries.forEach((at, i) => {
      const isLast = i === declined.nextTries.length - 1;
      steps.push({
        state: i === 0 ? "now" : "next",
        title:
          i === 0
            ? `${day(at)}: we try the card ${isLast ? "one last time" : "again"}`
            : `${day(at)}: ${isLast ? "last try" : "another try"}`,
        text:
          i === 0
            ? "Add money to the account before then and there’s nothing for you to do."
            : "We’ll email you the result either way.",
      });
    });
    if (!declined.nextTries.length && !readOnly) {
      steps.push({
        state: "now",
        title: "Now: pay another way",
        text: "We won’t try the card again. Use another card, or pay by bank transfer.",
      });
    }
  } else if (dueAt) {
    steps.push({
      state: readOnly ? "bad" : "now",
      title: `${day(dueAt)}: payment was due`,
      text: "Pay by card or bank transfer to settle it.",
    });
  }
  if (lastDay) {
    steps.push({
      state: readOnly ? "bad" : "next",
      title: `${day(lastDay)}: changes ${readOnly ? "stopped" : "stop"}`,
      text: "Everyone can still see their records, but nothing can be changed until it’s paid.",
    });
  }
  return steps;
}
