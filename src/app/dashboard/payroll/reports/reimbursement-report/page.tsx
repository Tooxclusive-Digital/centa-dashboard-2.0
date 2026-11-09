"use client";

import { useState } from "react";

import { DetailRow, formatDay } from "@/app/dashboard/performance/_components/detail-row";
import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { ExportMenu } from "@/shared/ui/export-menu";
import GenericSheet from "@/shared/ui/generic-sheet";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import { formatCurrency } from "@/shared/utils/formatCurrency";

import { FilterSection } from "./_components/FilterSection";
import { ReimbursementColumns, type ReimbursementRow } from "./_components/ReimbursementColumns";

export default function ReimbursementReportPage() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState<ReimbursementRow | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const params = new URLSearchParams();
  if (fromDate) params.append("fromDate", fromDate);
  if (toDate) params.append("toDate", toDate);
  if (statusFilter) params.append("status", statusFilter);

  const { data, isPending, refetch } = useReport<ReimbursementRow[]>(
    ["reimbursement-report", fromDate, toDate, statusFilter],
    `/api/expenses/reimbursement-report?${params.toString()}`,
  );

  return (
    <>
      <PageHeader title="Reimbursements" description="All expense reimbursement records.">
        <ExportMenu
          exportPath="/api/expenses/reimbursement-report/export"
          query={{ fromDate, toDate, status: statusFilter }}
        />
      </PageHeader>

      <FilterSection
        fromDate={fromDate}
        setFromDate={setFromDate}
        toDate={toDate}
        setToDate={setToDate}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        resetFilters={() => {
          setFromDate("");
          setToDate("");
          setStatusFilter("");
        }}
      />

      {isPending ? (
        <Skeleton className="h-[320px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Reimbursements didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="-mt-5">
          <DataTable columns={ReimbursementColumns} data={data} onRowClick={(row) => {
            setSelected(row);
            setSheetOpen(true);
          }} />
        </div>
      )}

      <GenericSheet
        trigger={<></>}
        title="Reimbursement"
        description={selected?.requester}
        position="right"
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      >
        {selected ? (
          <dl className="mt-4">
            <DetailRow label="Amount">{formatCurrency(Number(selected.amount))}</DetailRow>
            <DetailRow label="Status">
              <StatusBadge status={selected.status as StatusBadgeProps["status"]} />
            </DetailRow>
            <DetailRow label="Category">{selected.category || "–"}</DetailRow>
            <DetailRow label="Purpose">{selected.purpose || "–"}</DetailRow>
            <DetailRow label="Expense date">{formatDay(selected.date)}</DetailRow>
            <DetailRow label="Submitted">{formatDay(selected.submittedAt)}</DetailRow>
            <DetailRow label="Payment method">{selected.paymentMethod || "–"}</DetailRow>
            <DetailRow label="Approved by">{selected.approvedBy || "–"}</DetailRow>
            <DetailRow label="Approved on">{formatDay(selected.approvalDate)}</DetailRow>
          </dl>
        ) : null}
      </GenericSheet>
    </>
  );
}
