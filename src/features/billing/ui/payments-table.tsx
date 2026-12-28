"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";

import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { DownloadIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { MobileRow } from "@/shared/ui/mobile-row";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

import { BILLING_HOME, useDownloadReceipt, usePayments } from "../api";
import { CYCLES, day, naira, tableDate } from "../format";
import type { Payment } from "../types";

const STATUS: Record<Payment["status"], { badge: StatusBadgeProps["status"]; label: string }> = {
  paid: { badge: "paid", label: "Paid" },
  // Money we hold for them: a card check, or a bill that had changed.
  credited: { badge: "upcoming", label: "Kept as credit" },
  pending: { badge: "pending", label: "Waiting" },
  failed: { badge: "overdue", label: "Declined" },
  closed: { badge: "cancelled", label: "Closed" },
};

function whatFor(payment: Payment) {
  if (payment.kind === "card") return "Checking a new card";
  const plan = payment.planName ?? "CentaHR";
  if (payment.kind === "change") return `Change to ${plan}`;
  return payment.billingCycle ? `${plan}, ${CYCLES[payment.billingCycle].label.toLowerCase()}` : plan;
}

const covers = ({ kind, periodStart, periodEnd }: Payment) =>
  kind !== "card" && periodStart && periodEnd ? `${day(periodStart)} to ${day(periodEnd)}` : null;

const paidWith = (payment: Payment) =>
  payment.paidWith ?? (payment.method === "transfer" ? "Bank transfer" : "Card");

/** What came from their pocket: the bill, less any credit used on it. */
const taken = (payment: Payment) => payment.amountNGN - payment.creditNGN;

function Receipt({ payment }: { payment: Payment }) {
  const download = useDownloadReceipt();
  if (payment.status === "pending" && payment.method === "transfer") {
    return (
      <Button asChild variant="outline" size="sm">
        <Link href={`${BILLING_HOME}/transfer/${encodeURIComponent(payment.reference)}`}>Where to pay</Link>
      </Button>
    );
  }
  if (payment.status !== "paid") return <span className="text-ink-3">–</span>;
  return (
    <Button
      variant="outline"
      size="sm"
      isLoading={download.isPending}
      onClick={() => download.mutate(payment)}
      aria-label={`Download the receipt for ${tableDate(payment.paidAt ?? payment.createdAt)}`}
    >
      {download.isPending ? null : <DownloadIcon />}
      Receipt
    </Button>
  );
}

const COLUMNS: ColumnDef<Payment, unknown>[] = [
  {
    id: "date",
    header: "Date",
    cell: ({ row }) => (
      <span className="whitespace-nowrap">{tableDate(row.original.paidAt ?? row.original.createdAt)}</span>
    ),
  },
  {
    id: "for",
    header: "What for",
    cell: ({ row }) => (
      <span>
        {whatFor(row.original)}
        {covers(row.original) ? (
          <span className="block text-[13px] font-normal text-ink-3">{covers(row.original)}</span>
        ) : null}
      </span>
    ),
  },
  {
    id: "people",
    header: "People",
    cell: ({ row }) => <span className="tabular-nums">{row.original.people ?? "–"}</span>,
  },
  { id: "with", header: "Paid with", cell: ({ row }) => paidWith(row.original) },
  {
    id: "amount",
    header: "Amount",
    cell: ({ row }) => (
      <span className="tabular-nums">
        {naira(taken(row.original))}
        {row.original.creditNGN ? (
          <span className="block text-[13px] font-normal text-ink-3">
            and {naira(row.original.creditNGN)} credit
          </span>
        ) : null}
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = STATUS[row.original.status];
      return (
        <span title={row.original.failureReason ?? undefined}>
          <StatusBadge status={status.badge} label={status.label} className="normal-case" />
        </span>
      );
    },
  },
  { id: "receipt", header: "Receipt", cell: ({ row }) => <Receipt payment={row.original} /> },
];

function PhoneRow({ row }: DataTableMobileRowProps<Payment>) {
  const payment = row.original;
  const status = STATUS[payment.status];
  return (
    <MobileRow
      title={whatFor(payment)}
      subtitle={tableDate(payment.paidAt ?? payment.createdAt)}
      trailing={<StatusBadge status={status.badge} label={status.label} className="normal-case" />}
      details={[
        { label: "Amount", value: naira(taken(payment)) },
        { label: "Paid with", value: paidWith(payment) },
      ]}
    >
      <Receipt payment={payment} />
    </MobileRow>
  );
}

export function PaymentsTable() {
  const { data, isPending, refetch } = usePayments();
  return (
    <section aria-labelledby="billing-payments">
      <h2 id="billing-payments" className="text-base font-semibold text-ink">
        Payments
      </h2>
      {isPending ? (
        <Skeleton className="mt-5 h-52 rounded-2xl" />
      ) : !data ? (
        <div className="mt-5">
          <LoadError message="Your payments didn’t load." onRetry={() => refetch()} />
        </div>
      ) : data.length ? (
        <DataTable
          columns={COLUMNS}
          data={data}
          mobileRow={PhoneRow}
          getRowId={(payment) => payment.id}
          showSearch={false}
          preserveOrder
          defaultPageSize={10}
          pageSizeOptions={[10, 25, 50]}
        />
      ) : (
        <p className="mt-3 rounded-2xl border border-line-soft bg-white px-5 py-6 text-sm text-ink-3">
          No payments yet. Each one shows here with its receipt.
        </p>
      )}
    </section>
  );
}
