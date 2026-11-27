"use client";

import { useRouter } from "next/navigation";

import { useReport } from "@/features/reports/hooks/use-report";
import { ReportDownloadButton } from "@/features/reports/ui/report-download-button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { LoanMonthlySummaryChart, type MonthlySummary } from "./_components/LoanMonthlySummary";
import { LoanOutstandingColumns, type LoanOutstandingRow } from "./_components/LoanOutstandingColumns";

type LoanSummary = {
  monthlySummary: MonthlySummary[];
  outstandingSummary: LoanOutstandingRow[];
};

export default function LoanMonthlySummaryPage() {
  const router = useRouter();
  const { data, isPending, refetch } = useReport<LoanSummary>(
    ["loan-balance-report"],
    "/api/payroll-report/summary",
  );

  return (
    <>
      <PageHeader title="Loan monthly summary" description="Loans issued, repaid and still outstanding.">
        <ReportDownloadButton path="/api/payroll-report/gen-loan-summary" />
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[420px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="The loan summary didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          <LoanMonthlySummaryChart data={data.monthlySummary} />
          <section>
            <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">By employee</h2>
            <DataTable
              columns={LoanOutstandingColumns}
              data={data.outstandingSummary}
              filterKey="employeeName"
              filterPlaceholder="Search employees"
              onRowClick={(row) => router.push(`/dashboard/employees/${row.employeeId}?tab=payroll`)}
            />
          </section>
        </>
      )}
    </>
  );
}
