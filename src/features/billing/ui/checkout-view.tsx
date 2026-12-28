"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import FormError from "@/shared/ui/form-error";
import { BankIcon, LockIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import { BILLING_HOME, useCheckout, usePlanOptions } from "../api";
import { CYCLES, day, naira, people } from "../format";
import { rememberModules } from "../modules-before";
import { isPay, optionFor, plusVat, priceLine } from "../plans";
import type { BillLine, BillingCycle, BillingOverview, Plan } from "../types";
import { BillingSkeleton, WhoCanPay } from "./billing-shell";
import { BillLines, Big, Note, OptionCard } from "./parts";

export type Method = "card" | "transfer";

type Bill = {
  plan: Plan | null;
  planName: string;
  billingCycle: BillingCycle;
  lines: BillLine[];
  creditNGN: number;
  toPayNGN: number;
  /** The end of what this pays for. */
  paidTo: string;
  /** About what the next one will be. */
  nextNGN: number | null;
};

type Props = {
  billing: BillingOverview;
  /** Pay for the next period of the plan they have. */
  renew: boolean;
  planKey: string | null;
  cycle: BillingCycle;
  method: Method | null;
};

/** What they're paying for, how, and where the receipt goes. */
export function CheckoutView(props: Props) {
  const { billing, renew } = props;
  const { data: options, isPending, refetch } = usePlanOptions();
  const [cycle, setCycle] = useState(props.cycle);

  if (!billing.canPay) {
    return (
      <>
        <PageHeader title="Pay" />
        <WhoCanPay billing={billing} />
      </>
    );
  }
  if (!renew && isPending) return <BillingSkeleton />;
  if (!renew && !options) return <LoadError message="The price didn’t load." onRetry={() => refetch()} />;

  const plan = billing.plans.find((p) => p.key === props.planKey) ?? null;
  const picked = plan ? optionFor(options, plan.key, cycle) : null;
  const { nextPayment } = billing;
  let bill: Bill | null = null;
  if (renew && nextPayment) {
    bill = {
      ...nextPayment,
      plan: billing.plans.find((p) => p.name === nextPayment.planName) ?? null,
      paidTo: nextPayment.covers.to,
      nextNGN: nextPayment.amountNGN,
    };
  } else if (!renew && plan && isPay(picked)) {
    bill = { ...picked, plan, planName: plan.name, nextNGN: picked.nextNGN };
  }

  if (!bill) {
    return (
      <>
        <PageHeader title={plan && !renew ? plan.name : "Pay"} />
        <div className="flex flex-col items-start gap-4 rounded-[20px] border border-line-soft bg-white px-6 py-6 text-sm text-ink">
          <p>
            {picked?.action === "ask"
              ? picked.why
              : picked?.action === "current"
                ? `You’re already on ${plan?.name}, and there’s nothing to pay yet.`
                : picked?.action === "later"
                  ? `${plan?.name} starts on ${day(picked.from)}, when the time you’ve paid for ends. There’s nothing to pay today.`
                  : "There’s nothing to pay right now."}
          </p>
          <Button asChild variant="outline">
            <Link href={`${BILLING_HOME}/plans`}>See the plans</Link>
          </Button>
        </div>
      </>
    );
  }

  // The lengths of time this plan can be paid for today.
  const cycles = renew ? [] : (options?.options ?? []).filter((o) => o.planKey === plan?.key && isPay(o));
  return (
    <PayForm
      billing={billing}
      bill={bill}
      renew={renew}
      firstMethod={props.method}
      title={titleOf(billing, bill, renew)}
      howOften={
        cycles.length > 1 ? (
          <DashboardCard title="How often do you want to pay?">
            <div role="radiogroup" aria-label="How often" className="flex flex-col gap-2.5">
              {cycles
                .sort((a, b) => CYCLES[a.billingCycle].months - CYCLES[b.billingCycle].months)
                .map((option) => (
                  <OptionCard
                    key={option.billingCycle}
                    name="how-often"
                    checked={option.billingCycle === cycle}
                    onChange={() => setCycle(option.billingCycle)}
                    title={CYCLES[option.billingCycle].label}
                    right={
                      option.priceNGN === null
                        ? undefined
                        : `${naira(option.priceNGN)} ${CYCLES[option.billingCycle].per}${plusVat(billing.vatPercent)}`
                    }
                  >
                    {option.billingCycle === "annual" && option.priceNGN !== null
                      ? `Two months free. You keep ${naira(option.priceNGN / 5)} a year.`
                      : "The amount follows your headcount each time."}
                  </OptionCard>
                ))}
            </div>
          </DashboardCard>
        ) : null
      }
    />
  );
}

function titleOf(billing: BillingOverview, bill: Bill, renew: boolean) {
  const theirs = billing.status === "trialing" ? null : (billing.paidPlan ?? billing.plan);
  if (renew) return `Pay for ${bill.planName}`;
  if (theirs?.name === bill.planName) {
    return bill.billingCycle === billing.billingCycle
      ? `Pay for ${bill.planName}`
      : `Pay ${CYCLES[bill.billingCycle].adverb} for ${bill.planName}`;
  }
  return theirs && bill.plan && bill.plan.rank > theirs.rank ? `Move to ${bill.planName}` : `Choose ${bill.planName}`;
}

function PayForm({
  billing,
  bill,
  renew,
  firstMethod,
  title,
  howOften,
}: {
  billing: BillingOverview;
  bill: Bill;
  renew: boolean;
  firstMethod: Method | null;
  title: string;
  howOften: React.ReactNode;
}) {
  const { online, accountNumber, openTransfer, card } = billing;
  const { data: session } = useSession();
  const router = useRouter();
  const checkout = useCheckout();
  const [method, setMethod] = useState<Method>(online ? (firstMethod ?? "card") : "transfer");
  // Ticked, unless they've turned it off before.
  const [autoPay, setAutoPay] = useState(card ? billing.autoPay : true);
  const [email, setEmail] = useState(billing.billing.email ?? session?.user?.email ?? "");
  const [phone, setPhone] = useState("");
  const [leaving, setLeaving] = useState(false);

  const byCard = method === "card";
  const free = bill.toPayNGN === 0;
  // Banks ask for one before they open an account number.
  const needsPhone = !byCard && !free && online && !accountNumber && !billing.billing.phone;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    checkout.mutate(
      {
        ...(renew ? { renew: true } : { planKey: bill.plan?.key, billingCycle: bill.billingCycle }),
        method,
        ...(byCard ? { autoPay } : {}),
        receiptEmail: email,
        ...(needsPhone ? { phone } : {}),
      },
      {
        onSuccess: ({ reference, status, payUrl }) => {
          setLeaving(true);
          rememberModules(reference, billing.plan?.modules.map(({ key }) => key) ?? []);
          const at = encodeURIComponent(reference);
          if (payUrl) window.location.assign(payUrl);
          else if (status === "paid") router.push(`${BILLING_HOME}/paid?reference=${at}`);
          else router.push(`${BILLING_HOME}/transfer/${at}`);
        },
      },
    );
  };

  return (
    <>
      <PageHeader title={title} />
      <form onSubmit={submit} className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <div className="flex min-w-0 flex-col gap-5">
          {openTransfer ? (
            <Note tone="warn" className="px-5 py-4 text-sm">
              You have a transfer of {naira(openTransfer.amountNGN)} waiting to arrive. If you’ve sent it already, don’t
              pay again: give it a few minutes. This payment takes its place.
            </Note>
          ) : null}
          {howOften}
          {free ? null : (
            <DashboardCard title="How do you want to pay?">
              <div role="radiogroup" aria-label="Pay with" className="flex flex-col gap-2.5">
                {online ? (
                  <OptionCard name="pay-with" checked={byCard} onChange={() => setMethod("card")} title="Card">
                    Opens straight away. Visa, Mastercard or Verve.
                  </OptionCard>
                ) : null}
                <OptionCard
                  name="pay-with"
                  checked={!byCard}
                  onChange={() => setMethod("transfer")}
                  title="Bank transfer"
                >
                  {online
                    ? "You get an account number of your own. Your finance team can pay it from any bank app."
                    : "We show you where to pay. Your finance team can pay it from any bank app."}
                </OptionCard>
              </div>
              {byCard ? (
                <label className="flex cursor-pointer items-start gap-3 border-t border-line-faint pt-4 text-sm">
                  <Checkbox
                    checked={autoPay}
                    onCheckedChange={(on) => setAutoPay(on === true)}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="block font-semibold text-ink">
                      {card && billing.autoPay ? "Charge this card from now on" : "Pay automatically from now on"}
                    </span>
                    <span className="block text-[13.5px] text-ink-2">
                      {card && billing.autoPay ? `It takes the place of ${card.label}. ` : null}We’ll email you the amount 7 days before each charge. Turn it off at any time.
                    </span>
                  </span>
                </label>
              ) : needsPhone ? (
                <div className="border-t border-line-faint pt-4">
                  <Label htmlFor="pay-phone">Phone number</Label>
                  <Input
                    id="pay-phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    aria-describedby="pay-phone-why"
                  />
                  <p id="pay-phone-why" className="mt-1.5 text-[13px] text-ink-3">
                    The bank asks for one before it opens your account number.
                  </p>
                </div>
              ) : null}
            </DashboardCard>
          )}
          <DashboardCard title="Where should the receipt go?">
            <div>
              <Label htmlFor="receipt-email">Email</Label>
              <Input
                id="receipt-email"
                type="email"
                autoComplete="email"
                required
                maxLength={255}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </DashboardCard>
        </div>

        <aside
          aria-label="What you’ll pay"
          className="flex flex-col gap-[18px] rounded-[20px] border border-line-soft bg-white p-6 lg:sticky lg:top-5"
        >
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-[-0.025em] text-ink">
              {bill.planName} for {people(billing.activeEmployees)}
            </h2>
            <p className="mt-0.5 text-sm text-ink-2">
              {billing.amountIsAgreed || !bill.plan
                ? "A price agreed with you"
                : priceLine(bill.plan, billing.activeEmployees, billing.vatPercent)}
            </p>
          </div>
          <div className="border-t border-line-faint pt-4">
            <BillLines lines={bill.lines} creditNGN={bill.creditNGN} />
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-line-faint pt-4">
            <span className="text-base font-semibold text-ink">Pay today</span>
            <Big className="text-[32px] text-ink">{naira(bill.toPayNGN)}</Big>
          </div>
          <FormError message={checkout.isError ? extractErrorMessage(checkout.error) : undefined} className="mt-0" />
          <Button type="submit" size="lg" isLoading={checkout.isPending || leaving}>
            {free ? (
              `Confirm ${bill.planName}`
            ) : byCard ? (
              <>
                <LockIcon />
                Pay {naira(bill.toPayNGN)}
              </>
            ) : (
              <>
                <BankIcon />
                {online && !accountNumber ? "Get the account number" : "See where to pay"}
              </>
            )}
          </Button>
          {free ? null : (
            <p className="text-[13px] text-ink-2">
              {byCard
                ? "You’ll enter your card on Paystack’s secure page. CentaHR never sees the number."
                : `${bill.planName} is settled as soon as the transfer lands.`}
            </p>
          )}
          <p className="border-t border-line-faint pt-3.5 text-[13.5px] text-ink">
            <strong className="font-semibold">After that:</strong>{" "}
            {bill.nextNGN !== null ? `about ${naira(bill.nextNGN)}` : "your next payment is"} on {day(bill.paidTo)}, for
            the people you have then.
          </p>
        </aside>
      </form>
    </>
  );
}
