"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { useReport } from "@/features/reports/hooks/use-report";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";
import { extractErrorMessage } from "@/shared/utils/errorHandler";
import { Button } from "@/shared/ui/button";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { DetailRow } from "@/shared/ui/detail-row";
import FormError from "@/shared/ui/form-error";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import { Textarea } from "@/shared/ui/textarea";

type Plan = {
  key: string;
  name: string;
  pricePerEmployeeNGN: number | null;
  minimumMonthlyNGN: number | null;
  modules: { key: string; label: string }[];
};

type BillingSummary = {
  plan: Plan | null;
  status: "trialing" | "active" | "past_due" | "cancelled" | null;
  billingCycle: "monthly" | "quarterly" | "semiannual" | "annual" | null;
  billingCycleLabel: string | null;
  activeEmployees: number;
  amountNGN: number | null;
  amountIsAgreed: boolean;
  dueAt: string | null;
  daysUntilDue: number | null;
  readOnly: boolean;
  coreFeatures: string;
  contactEmail: string;
  plans: Plan[];
  billing: {
    email: string | null;
    contactName: string | null;
    phone: string | null;
    address: string | null;
  };
};

const BILLING_KEY = ["billing", "summary"];

const STATUS: Record<
  NonNullable<BillingSummary["status"]>,
  { badge: StatusBadgeProps["status"]; label: string }
> = {
  trialing: { badge: "upcoming", label: "Trial" },
  active: { badge: "active", label: "Active" },
  past_due: { badge: "overdue", label: "Past due" },
  cancelled: { badge: "cancelled", label: "Cancelled" },
};

/** The label beside the due date, by status. */
const DUE_LABEL: Record<NonNullable<BillingSummary["status"]>, string> = {
  trialing: "Trial ends",
  active: "Paid until",
  past_due: "Was due",
  cancelled: "Ended",
};

const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;

/** "₦1,500 per employee a month, minimum ₦35,000", or "Priced for you". */
function priceLine(plan: Plan) {
  if (plan.pricePerEmployeeNGN === null) return "Priced for your company";
  const each = `${naira(plan.pricePerEmployeeNGN)} per employee a month`;
  return plan.minimumMonthlyNGN ? `${each}, minimum ${naira(plan.minimumMonthlyNGN)}` : each;
}

function listLabels(labels: string[]) {
  if (labels.length <= 1) return labels.join("");
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

/** What the plan adds to the core, in words. */
function includesLine(plan: Plan, base: Plan | undefined, core: string) {
  if (!plan.modules.length || !base || base.key === plan.key) return core;
  return `Everything in ${base.name}, plus ${listLabels(plan.modules.map((m) => m.label.toLowerCase()))}`;
}

function relative(days: number | null) {
  if (days === null) return "";
  if (days > 1) return `in ${days} days`;
  if (days === 1) return "tomorrow";
  if (days === 0) return "today";
  return `${Math.abs(days)} day${days === -1 ? "" : "s"} ago`;
}

export function BillingPlanView() {
  const { data: session } = useSession();
  const canManage = ((session?.permissions ?? []) as string[]).includes("billing.manage");
  const { data, isPending, refetch } = useReport<BillingSummary>(BILLING_KEY, "/api/billing");

  if (isPending) return <Skeleton className="h-[420px] max-w-[960px] rounded-[20px]" />;
  if (!data) return <LoadError message="Billing didn’t load." onRetry={() => refetch()} />;

  const status = data.status ? STATUS[data.status] : null;
  const due = data.dueAt ? format(parseISO(data.dueAt), "d MMMM yyyy") : null;

  return (
    <>
      <PageHeader
        title="Billing and plan"
        description="Your CentaHR plan, when it’s due, and where billing emails go."
      />

      {data.readOnly ? (
        <div role="alert" className="max-w-[960px] rounded-2xl bg-danger-soft px-5 py-4 text-sm text-danger-ink">
          <p className="font-semibold">Your account is read-only</p>
          <p className="mt-1">
            The subscription has lapsed. Everyone can still see their data, but nothing can be changed
            until it’s paid. Pay by transfer using the details in the renewal email, then reply with
            your receipt.
          </p>
        </div>
      ) : null}

      <div className="grid max-w-[960px] grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-2">
        <DashboardCard title="Plan">
          <dl>
            <DetailRow label="Plan">
              <span className="inline-flex items-center gap-2">
                {data.plan?.name ?? "–"}
                {status ? <StatusBadge status={status.badge} label={status.label} /> : null}
              </span>
            </DetailRow>
            {data.plan && !data.amountIsAgreed ? (
              <DetailRow label="Price">{priceLine(data.plan)}</DetailRow>
            ) : null}
            <DetailRow label="Active employees">{data.activeEmployees}</DetailRow>
            <DetailRow label="Billing">{data.billingCycleLabel ?? "–"}</DetailRow>
            <DetailRow label="Amount per period">
              {data.amountNGN !== null ? naira(data.amountNGN) : "Agreed with you"}
              {data.amountNGN !== null ? (
                <span className="block text-[13px] font-normal text-ink-3">
                  {data.amountIsAgreed
                    ? "As agreed"
                    : data.billingCycle === "annual"
                      ? "Two months free"
                      : "Changes as you hire"}
                </span>
              ) : null}
            </DetailRow>
            {data.status && due ? (
              <DetailRow label={DUE_LABEL[data.status]}>
                {due}
                {data.daysUntilDue !== null ? (
                  <span className="block text-[13px] font-normal text-ink-3">
                    {relative(data.daysUntilDue)}
                  </span>
                ) : null}
              </DetailRow>
            ) : null}
          </dl>
        </DashboardCard>

        <DashboardCard title="How you pay">
          <div className="flex flex-col gap-3 text-sm text-ink-2">
            <p>
              You pay for each active employee each month, or the plan’s minimum if that’s higher.
              People who have left don’t count. Paying yearly gets two months free.
            </p>
            <p>
              We email your billing contact 7 days, 3 days and 1 day before payment is due, with the
              amount and our bank details.
            </p>
            <p>
              Pay by bank transfer, using your company name as the narration, and reply to the email
              with your receipt. We’ll confirm it and extend your plan.
            </p>
            <p>
              If it isn’t paid within 8 days of the due date, the account becomes read-only until it
              is. A trial becomes read-only as soon as it ends.
            </p>
          </div>
        </DashboardCard>

        <PlansCard summary={data} />

        <BillingDetails summary={data} canManage={canManage} />
      </div>
    </>
  );
}

function PlansCard({ summary }: { summary: BillingSummary }) {
  const base = summary.plans[0];
  return (
    <DashboardCard
      title="Plans"
      description="Every plan includes staff records, leave, attendance and the employee app."
      className="lg:col-span-2"
    >
      <dl>
        {summary.plans.map((plan) => (
          <div
            key={plan.key}
            className="flex flex-col gap-1 border-t border-line-faint py-3 text-sm first:border-t-0 first:pt-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
          >
            <dt className="shrink-0 sm:w-40">
              <span className="inline-flex items-center gap-2 font-semibold text-ink">
                {plan.name}
                {plan.key === summary.plan?.key ? (
                  <StatusBadge status="active" label="Your plan" />
                ) : null}
              </span>
            </dt>
            <dd className="min-w-0 flex-1 text-ink-2">
              {includesLine(plan, base, summary.coreFeatures)}
            </dd>
            <dd className="shrink-0 text-ink sm:text-right">{priceLine(plan)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[13px] text-ink-3">
        To change plan, write to {summary.contactEmail} or reply to a renewal email. The new plan’s
        modules open as soon as we switch it, and the next renewal email shows the new amount.
      </p>
    </DashboardCard>
  );
}

function BillingDetails({ summary, canManage }: { summary: BillingSummary; canManage: boolean }) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [values, setValues] = useState({ email: "", contactName: "", phone: "", address: "" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setValues({
      email: summary.billing.email ?? "",
      contactName: summary.billing.contactName ?? "",
      phone: summary.billing.phone ?? "",
      address: summary.billing.address ?? "",
    });
  }, [summary]);

  const set = (key: keyof typeof values) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => setValues((v) => ({ ...v, [key]: e.target.value }));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await axios.patch("/api/billing/details", {
        billingEmail: values.email,
        billingContactName: values.contactName,
        billingPhone: values.phone,
        billingAddress: values.address,
      });
      await queryClient.invalidateQueries({ queryKey: BILLING_KEY });
      toast({ title: "Billing details saved", variant: "success" });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardCard
      title="Billing details"
      description="Where renewal emails go, and who they’re addressed to."
      className="lg:col-span-2"
    >
      {!summary.billing.email ? (
        <p className="mb-4 rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning-ink">
          There’s no billing email yet. Renewal emails only go to the billing email, so add one
          {canManage ? "." : ": ask an admin."}
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="billing-email">Billing email</Label>
          <Input
            id="billing-email"
            type="email"
            value={values.email}
            onChange={set("email")}
            disabled={!canManage}
            placeholder="accounts@yourcompany.com"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="billing-contact">Contact name</Label>
          <Input
            id="billing-contact"
            value={values.contactName}
            onChange={set("contactName")}
            disabled={!canManage}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="billing-phone">Phone</Label>
          <Input
            id="billing-phone"
            value={values.phone}
            onChange={set("phone")}
            disabled={!canManage}
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor="billing-address">Billing address</Label>
          <Textarea
            id="billing-address"
            rows={3}
            value={values.address}
            onChange={set("address")}
            disabled={!canManage}
          />
        </div>
      </div>
      {error ? <FormError message={error} /> : null}
      {canManage ? (
        <div className="mt-5 flex justify-end">
          <Button onClick={save} isLoading={saving}>
            Save billing details
          </Button>
        </div>
      ) : (
        <p className="mt-4 text-[13px] text-ink-3">Only admins can change the billing details.</p>
      )}
    </DashboardCard>
  );
}
