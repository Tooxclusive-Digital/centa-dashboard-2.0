"use client";

import Link from "next/link";

import { Button } from "@/shared/ui/button";
import PageHeader from "@/shared/ui/page-header";

import { BILLING_HOME, usePayments } from "../api";
import { naira } from "../format";
import { cardInstead } from "../plans";
import type { BillingOverview } from "../types";
import { BillingDetails } from "./billing-details";
import { DueView } from "./due-view";
import { EndedView, TrialView } from "./trial-view";
import { HowYouPay } from "./how-you-pay";
import { PayingView } from "./paying-view";
import { PaymentsTable } from "./payments-table";

/** Billing and plan: on a trial, paying, or with something to pay. */
export function BillingHome({ billing }: { billing: BillingOverview }) {
  const ended = !billing.plan || billing.status === "cancelled";
  const trial = billing.status === "trialing";
  const due = !ended && !trial && billing.dueAt !== null && new Date(billing.dueAt) <= new Date();

  return (
    <>
      <PageHeader title="Billing and plan">
        {billing.canPay && !trial && !ended ? (
          <Button asChild variant={due ? "outline" : "default"}>
            <Link href={`${BILLING_HOME}/plans`}>Change plan</Link>
          </Button>
        ) : null}
      </PageHeader>

      {billing.openTransfer ? <WaitingForTransfer billing={billing} /> : null}

      {ended ? (
        <EndedView billing={billing} />
      ) : trial ? (
        <TrialView billing={billing} />
      ) : due ? (
        <>
          <DueView billing={billing} />
          <HowYouPay billing={billing} due />
        </>
      ) : (
        <PayingView billing={billing} />
      )}

      <Payments always={!trial && !ended} />
      <BillingDetails billing={billing} />
    </>
  );
}

/** Nothing to show in a trial until there's been a payment. */
function Payments({ always }: { always: boolean }) {
  const { data } = usePayments();
  return always || data?.length ? <PaymentsTable /> : null;
}

function WaitingForTransfer({ billing }: { billing: BillingOverview }) {
  const { openTransfer } = billing;
  if (!openTransfer) return null;
  const byCard = cardInstead(billing, openTransfer);
  const link =
    "font-semibold text-warning-ink underline underline-offset-[3px] hover:text-warning-ink";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-warning-soft px-5 py-4 text-sm text-warning-ink">
      <p>
        <strong className="font-semibold">
          We’re waiting for your transfer of {naira(openTransfer.amountNGN)}.
        </strong>{" "}
        {openTransfer.planName ? `It’s for ${openTransfer.planName}.` : null}
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link href={`${BILLING_HOME}/transfer/${encodeURIComponent(openTransfer.reference)}`} className={link}>
          See where to pay
        </Link>
        {byCard ? (
          <Link href={byCard} className={link}>
            Pay by card instead
          </Link>
        ) : null}
      </div>
    </div>
  );
}
