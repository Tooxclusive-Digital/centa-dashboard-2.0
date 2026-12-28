"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { DetailRow } from "@/shared/ui/detail-row";
import FormError from "@/shared/ui/form-error";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import { BILLING_HOME, useChangePlan, usePlanOptions, useUsage } from "../api";
import { CYCLES, day, listWords, naira, people } from "../format";
import { MODULES, extraModules, optionFor, priceLine } from "../plans";
import type { BillingCycle, BillingOverview, ModuleKey, Plan } from "../types";
import { BillingSkeleton, WhoCanPay } from "./billing-shell";
import { Tag, TileRow } from "./parts";

/** What a smaller plan leaves out, before they choose it. */
export function MoveDownView({
  billing,
  planKey,
  cycle,
}: {
  billing: BillingOverview;
  planKey: string | null;
  cycle: BillingCycle;
}) {
  const { data: options, isPending, refetch } = usePlanOptions();
  const plan = billing.plans.find((p) => p.key === planKey) ?? null;
  const theirs = billing.paidPlan ?? billing.plan;
  const option = plan ? optionFor(options, plan.key, cycle) : null;
  const title = plan ? `Move down to ${plan.name}` : "Move down";

  if (!billing.canPay) {
    return (
      <>
        <PageHeader title={title} />
        <WhoCanPay billing={billing} />
      </>
    );
  }
  if (isPending) return <BillingSkeleton />;
  if (!options) return <LoadError message="The plan didn’t load." onRetry={() => refetch()} />;
  if (!plan || !theirs || option?.action !== "later") {
    return (
      <>
        <PageHeader title={title} />
        <div className="flex flex-col items-start gap-4 rounded-[20px] border border-line-soft bg-white px-6 py-6 text-sm text-ink">
          <p>{option?.action === "ask" ? option.why : "You can’t move down to that plan right now."}</p>
          <Button asChild variant="outline">
            <Link href={`${BILLING_HOME}/plans`}>See the plans</Link>
          </Button>
        </div>
      </>
    );
  }

  const theirCycle = billing.billingCycle ?? "monthly";
  const now = optionFor(options, theirs.key, theirCycle)?.nextNGN ?? null;
  const saves = theirCycle === cycle && now !== null && option.nextNGN !== null ? now - option.nextNGN : 0;
  return (
    <MoveDown
      billing={billing}
      plan={plan}
      theirs={theirs}
      cycle={cycle}
      from={option.from}
      nextNGN={option.nextNGN}
      saves={saves}
    />
  );
}

function MoveDown({
  billing,
  plan,
  theirs,
  cycle,
  from,
  nextNGN,
  saves,
}: {
  billing: BillingOverview;
  plan: Plan;
  theirs: Plan;
  cycle: BillingCycle;
  from: string;
  nextNGN: number | null;
  saves: number;
}) {
  const router = useRouter();
  const change = useChangePlan();
  const [reason, setReason] = useState<string | null>(null);
  const lost = extraModules(theirs, plan);
  const reasons = [
    "It costs too much",
    ...(lost.length ? [`We don’t use ${listWords(lost.map((key) => MODULES[key].word))}`] : []),
    "We’re moving to something else",
    "Another reason",
  ];

  const confirm = () =>
    change.mutate(
      { planKey: plan.key, billingCycle: cycle, ...(reason ? { reason: reason.slice(0, 255) } : {}) },
      {
        onSuccess: () => {
          toast.success(`You move down to ${plan.name} on ${day(from)}`);
          router.push(BILLING_HOME);
        },
      },
    );

  return (
    <>
      <PageHeader title={`Move down to ${plan.name}`} />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <div className="flex min-w-0 flex-col gap-5">
          <WhatCloses lost={lost} from={from} />
          <DashboardCard title="Mind telling us why?" description="You can skip this.">
            <div role="radiogroup" aria-label="Why" className="flex flex-col gap-2.5 text-sm text-ink">
              {reasons.map((text) => (
                <label key={text} className="flex min-h-7 cursor-pointer items-center gap-3">
                  <input
                    type="radio"
                    name="why"
                    checked={reason === text}
                    onChange={() => setReason(text)}
                    className="size-[19px] shrink-0 accent-primary"
                  />
                  {text}
                </label>
              ))}
            </div>
          </DashboardCard>
        </div>

        <aside
          aria-label="Summary"
          className="flex flex-col gap-[18px] rounded-[20px] border border-line-soft bg-white p-6 lg:sticky lg:top-5"
        >
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-[-0.025em] text-ink">
              {plan.name} for {people(billing.activeEmployees)}
            </h2>
            <p className="mt-0.5 text-sm text-ink-2">{priceLine(plan, billing.activeEmployees, billing.vatPercent)}</p>
          </div>
          <dl>
            <DetailRow label={`Until ${day(from)}`}>{theirs.name}, already paid</DetailRow>
            {nextNGN !== null ? (
              <DetailRow label={`From ${day(from)}`}>
                {naira(nextNGN)} {CYCLES[cycle].per}
              </DetailRow>
            ) : null}
            {saves > 0 ? (
              <DetailRow label="You save">
                {naira(saves)} {CYCLES[cycle].per}
              </DetailRow>
            ) : null}
            <DetailRow label="Pay today">₦0</DetailRow>
          </dl>
          <FormError message={change.isError ? extractErrorMessage(change.error) : undefined} className="mt-0" />
          <div className="flex flex-col gap-2.5">
            <Button size="lg" onClick={confirm} isLoading={change.isPending || change.isSuccess}>
              Move down on {day(from)}
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href={BILLING_HOME}>Stay on {theirs.name}</Link>
            </Button>
          </div>
          <p className="text-[13.5px] text-ink-2">Change your mind at any time before {day(from)}.</p>
        </aside>
      </div>
    </>
  );
}

function WhatCloses({ lost, from }: { lost: ModuleKey[]; from: string }) {
  const { data: usage, isPending } = useUsage(true);
  if (!lost.length) return null;
  const closing = usage
    ? lost.flatMap((key) => MODULES[key].closes(usage))
    : lost.map((key) => ({ icon: MODULES[key].icon, name: MODULES[key].name, text: "", needsLook: false }));

  return (
    <DashboardCard
      title={`What closes on ${day(from)}`}
      description="Nothing is deleted. Move back up and it all opens again."
    >
      {isPending ? (
        <Skeleton className="h-40" />
      ) : (
        <ul className="flex flex-col text-sm">
          {closing.map((item) => (
            <TileRow
              key={item.name}
              icon={item.icon}
              name={item.name}
              text={item.text}
              className="border-t border-line-faint py-3 first:border-t-0 first:pt-0 last:pb-0"
            >
              <span className="max-sm:pl-[54px]">
                <Tag tone={item.needsLook ? "warn" : "grey"}>{item.needsLook ? "Needs a look" : "Records kept"}</Tag>
              </span>
            </TileRow>
          ))}
        </ul>
      )}
      {lost.includes("payroll") && usage?.payroll.runs ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-line-faint bg-subtle px-4 py-3.5 text-sm text-ink">
          <p>Want copies of your pay runs before they close?</p>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/payroll/history">Open payroll history</Link>
          </Button>
        </div>
      ) : null}
    </DashboardCard>
  );
}
