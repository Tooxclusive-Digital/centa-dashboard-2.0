"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { DetailRow } from "@/shared/ui/detail-row";
import { MailIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { BILLING_HOME, useTransfer } from "../api";
import { naira } from "../format";
import { cardInstead } from "../plans";
import type { BillingOverview, Transfer } from "../types";
import { BillingSkeleton } from "./billing-shell";
import { CopyButton, Note, Steps, TWO_COLUMNS } from "./parts";

/** Where to send the money. It moves on by itself when the transfer lands. */
export function TransferView({ billing, reference }: { billing: BillingOverview; reference: string }) {
  const { data: transfer, isPending, refetch } = useTransfer(reference);
  const router = useRouter();
  const status = transfer?.status;

  useEffect(() => {
    if (status === "paid") router.replace(`${BILLING_HOME}/paid?reference=${encodeURIComponent(reference)}`);
  }, [status, reference, router]);

  if (isPending || status === "paid") return <BillingSkeleton />;
  if (!transfer) return <LoadError message="The transfer didn’t load." onRetry={() => refetch()} />;

  if (status !== "pending") {
    return (
      <>
        <PageHeader title="Pay by bank transfer" />
        <div className="flex flex-col items-start gap-4 rounded-[20px] border border-line-soft bg-white px-6 py-6 text-sm text-ink">
          <p>
            This bill is closed, because another one took its place. If you’ve sent money for it, we keep it on your
            account and it comes off your next bill.
          </p>
          <Button asChild>
            <Link href={BILLING_HOME}>Go to billing</Link>
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Pay by bank transfer" />
      <div className={TWO_COLUMNS}>
        <WhereToPay transfer={transfer} billing={billing} />
        <Waiting transfer={transfer} />
      </div>
    </>
  );
}

function WhereToPay({ transfer, billing }: { transfer: Transfer; billing: BillingOverview }) {
  const { bank, toPayNGN, receivedNGN } = transfer;
  const amount = naira(toPayNGN);
  const byCard = cardInstead(billing, transfer);

  return (
    <DashboardCard title={`Transfer ${amount}`} description="From any bank app, online banking or a branch.">
      {receivedNGN > 0 ? (
        <Note tone="good">
          {naira(receivedNGN)} has arrived. There’s {amount} left to pay.
        </Note>
      ) : null}
      {bank ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-primary-soft px-5 py-4">
            <div>
              <p className="text-[13.5px] text-ink-2">Account number</p>
              <p className="font-display text-[32px] font-semibold leading-tight tabular-nums text-ink sm:text-[40px]">
                {bank.accountNumber}
              </p>
            </div>
            <CopyButton value={bank.accountNumber} label="account number" variant="default" size="default" />
          </div>
          <dl>
            <DetailRow label="Bank">{bank.bankName}</DetailRow>
            <DetailRow label="Account name">{bank.accountName}</DetailRow>
            <DetailRow label="Amount">{amount}</DetailRow>
            {bank.narration ? (
              <DetailRow label="Narration">
                <span className="inline-flex flex-wrap items-center justify-end gap-2.5">
                  {bank.narration}
                  <CopyButton value={bank.narration} label="narration" />
                </span>
              </DetailRow>
            ) : null}
          </dl>
          {bank.narration ? (
            <p className="text-[13.5px] text-ink-2">
              Put the narration on the transfer. It’s how we know the money is from {billing.billing.companyName}.
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-line-faint bg-subtle px-4 py-3.5 text-sm text-ink">
            <p>
              <strong className="font-semibold">Does someone else make payments?</strong> Send them these details.
            </p>
            <Button asChild variant="outline" size="sm">
              <a href={emailLink(transfer, billing)}>
                <MailIcon />
                Email the details
              </a>
            </Button>
          </div>
        </>
      ) : (
        <p className="text-sm text-ink-2">
          Write to{" "}
          <a href={`mailto:${billing.contactEmail}`} className="font-semibold text-primary">
            {billing.contactEmail}
          </a>{" "}
          for our bank details, and mention {transfer.reference}.
        </p>
      )}
      {byCard ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-line-faint bg-subtle px-4 py-3.5 text-sm text-ink">
          <p>
            <strong className="font-semibold">Rather pay by card?</strong> It goes through straight away. Don’t do both.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href={byCard}>Pay by card</Link>
          </Button>
        </div>
      ) : null}
    </DashboardCard>
  );
}

/** Opens their own email app with everything filled in. */
function emailLink({ bank, toPayNGN, planName }: Transfer, billing: BillingOverview) {
  if (!bank) return `mailto:`;
  const lines = [
    `Please transfer ${naira(toPayNGN)} for ${billing.billing.companyName}’s CentaHR ${planName ?? "plan"}.`,
    "",
    `Bank: ${bank.bankName}`,
    `Account number: ${bank.accountNumber}`,
    `Account name: ${bank.accountName}`,
    `Amount: ${naira(toPayNGN)}`,
    ...(bank.narration ? [`Narration: ${bank.narration}`] : []),
  ];
  return `mailto:?subject=${encodeURIComponent("CentaHR payment details")}&body=${encodeURIComponent(lines.join("\r\n"))}`;
}

function Waiting({ transfer }: { transfer: Transfer }) {
  const { bank, planName, kind, toPayNGN } = transfer;
  const byItself = bank?.isTheirOwn === true;
  const plan = planName ?? "Your plan";
  return (
    <DashboardCard title="Waiting for your transfer">
      <Steps
        steps={[
          {
            state: "done",
            title: "Account number ready",
            text: byItself ? "It’s yours to keep. Use the same one for every payment." : "This is CentaHR’s own account.",
          },
          {
            state: "now",
            title: "Your transfer lands",
            text: byItself
              ? "We’re watching for it. It usually takes a few minutes."
              : "One of us checks for it, so it can take a little longer to confirm.",
          },
          {
            state: "next",
            title: kind === "renewal" ? `${plan} carries on` : `${plan} is yours`,
            text: "We email your receipt at the same time.",
          },
        ]}
      />
      <div className="flex flex-col gap-2.5 border-t border-line-faint pt-4 text-sm text-ink-2">
        <p>You can close this page. Nothing else to send us, and no receipt to email.</p>
        <p>
          If less than {naira(toPayNGN)} arrives, we keep it on your account and show you what’s left to pay. Pay within
          3 days: after that we work the amount out again.
        </p>
      </div>
    </DashboardCard>
  );
}
