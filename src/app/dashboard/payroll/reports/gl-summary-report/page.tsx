"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { ReportDownloadButton } from "@/features/reports/ui/report-download-button";
import { ReportMonthPicker, useReportMonth } from "@/features/reports/ui/report-month-picker";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

type GLSummaryData = {
  rows: { glAccountCode: string; yearMonth: string; label: string; debit: string; credit: string }[];
  columns: { field: string; title: string }[];
};

export default function GLSummaryTable() {
  const picker = useReportMonth();
  const { yearMonth } = picker;
  const { data, isPending, refetch } = useReport<GLSummaryData>(
    ["gl-report", yearMonth],
    `/api/payroll-report/gl-summary-from-payroll?month=${yearMonth}`,
  );

  return (
    <>
      <PageHeader title="GL summary" description="Payroll journal lines for your general ledger.">
        <ReportMonthPicker {...picker} />
        <ReportDownloadButton path={`/api/payroll-report/gen-gl-summary-from-payroll?month=${yearMonth}`} />
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[320px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="The GL summary didn’t load." onRetry={() => refetch()} />
      ) : data.rows?.length ? (
        <DashboardCard title="Journal lines">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {data.columns.map((col) => (
                    <TableHead key={col.field}>{col.title}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((row, index) => (
                  <TableRow key={index} className={row.label === "Total" ? "bg-surface font-semibold text-ink" : undefined}>
                    <TableCell>{row.glAccountCode}</TableCell>
                    <TableCell>{row.yearMonth}</TableCell>
                    <TableCell>{row.label}</TableCell>
                    <TableCell className="tabular-nums">{row.debit}</TableCell>
                    <TableCell className="tabular-nums">{row.credit}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DashboardCard>
      ) : (
        <DashboardCard title="Journal lines">
          <EmptyNote>No journal lines for this month.</EmptyNote>
        </DashboardCard>
      )}
    </>
  );
}
