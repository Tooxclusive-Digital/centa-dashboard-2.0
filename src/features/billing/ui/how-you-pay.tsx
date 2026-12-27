"use client";

import Link from "next/link";

import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { BankIcon, CreditCardIcon } from "@/shared/ui/icons";
import { Switch } from "@/shared/ui/switch";

import { BILLING_HOME, useAutoPay, useChangeCard } from "../api";
import { naira } from "../format";
import type { BillingOverview } from "../types";
import { CardMark, CopyButton, IconTile } from "./parts";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/**
 * The saved card, whether it's charged by itself, and paying by transfer.
 * When a bill is due, the ways to pay it are above this already.
 */
export function HowYouPay({ billing, due = false }: { billing: BillingOverview; due?: boolean }) {
  const { card, autoPay, accountNumber, canPay, online, nextPayment } = billing;
  const setAutoPay = useAutoPay();
  const month = card?.expMonth ? MONTHS[Number(card.expMonth) - 1] : null;
  const canPayNow = canPay && nextPayment !== null;

  return (
    <DashboardCard title="How you pay">
      <div className="flex flex-col text-sm">
        {card ? (
          <>
            <div className="flex items-center gap-3.5 pb-4">
              <CardMark brand={card.brand} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">{card.label}</p>
                {month && card.expYear ? (
                  <p className="text-[13px] text-ink-3">
                    Expires {month} {card.expYear}
                  </p>
                ) : null}
              </div>
              {canPay && online ? <ChangeCard label="Change card" title="Use a different card?" /> : null}
            </div>
            <div className="flex items-center gap-3.5 border-y border-line-faint py-4">
              <label htmlFor="auto-pay" className="min-w-0 flex-1 cursor-pointer">
                <span className="block font-semibold text-ink">Pay automatically</span>
                <span className="block text-[13px] text-ink-3">
                  We email you the amount 7 days before we charge the card.
                </span>
              </label>
              <Switch
                id="auto-pay"
                checked={setAutoPay.isPending ? setAutoPay.variables : autoPay}
                disabled={!canPay || setAutoPay.isPending}
                onCheckedChange={(on) => setAutoPay.mutate(on)}
              />
            </div>
          </>
        ) : online ? (
          <div className="flex items-center gap-3.5 border-b border-line-faint pb-4">
            <IconTile icon={CreditCardIcon} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">No card saved</p>
              <p className="text-[13px] text-ink-3">Save one and it pays each bill on the day it’s due.</p>
            </div>
            {canPay ? <ChangeCard label="Add a card" title="Add a card?" /> : null}
          </div>
        ) : null}

        <div className={card || online ? "flex items-center gap-3.5 pt-4" : "flex items-center gap-3.5"}>
          <IconTile icon={BankIcon} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">
              {card || online ? "Or pay by bank transfer" : "Pay by bank transfer"}
            </p>
            <p className="text-[13px] text-ink-3">
              {accountNumber
                ? `${accountNumber.bankName} ${accountNumber.accountNumber}, for your company only`
                : online
                  ? "You get an account number of your own the first time."
                  : "We show you where to pay, and confirm it when it lands."}
            </p>
          </div>
          {accountNumber ? (
            <CopyButton value={accountNumber.accountNumber} label="account number" />
          ) : canPayNow ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`${BILLING_HOME}/checkout?renew=1&with=transfer`}>Pay by transfer</Link>
            </Button>
          ) : null}
        </div>
      </div>
      {canPayNow && !autoPay && !due ? (
        <p className="border-t border-line-faint pt-4 text-sm text-ink-2">
          Don’t want to wait for the day?{" "}
          <Link
            href={`${BILLING_HOME}/checkout?renew=1`}
            className="font-semibold text-primary underline-offset-[3px] hover:text-primary-hover hover:underline"
          >
            Pay {naira(nextPayment.toPayNGN)} now
          </Link>
        </p>
      ) : null}
    </DashboardCard>
  );
}

/** Paystack can only save a card that has paid something, so it takes ₦100. */
function ChangeCard({ label, title }: { label: string; title: string }) {
  const change = useChangeCard();
  return (
    <ConfirmDialog
      title={title}
      description="Paystack’s page opens so you can enter the card. It takes ₦100 to check the card works, and that comes off your next bill."
      confirmLabel="Go to Paystack"
      destructive={false}
      onConfirm={async () => {
        const { payUrl } = await change.mutateAsync();
        window.location.assign(payUrl);
        return false; // Stays open while the page changes.
      }}
      trigger={
        <Button variant="outline" size="sm">
          {label}
        </Button>
      }
    />
  );
}
