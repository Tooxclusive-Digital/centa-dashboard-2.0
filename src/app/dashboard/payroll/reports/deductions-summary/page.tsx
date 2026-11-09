"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { ReportMonthPicker, useReportMonth } from "@/features/reports/ui/report-month-picker";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { ExportMenu } from "@/shared/ui/export-menu";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import type { DeductionBreakdownItem, EmployerCostBreakdownItem } from "@/types/deduction.type";

import { DeductionByEmployeeTable, type DeductionByEmployee } from "./_components/DeductionByEmployeeTable";
import { DeductionTrendChart } from "./_components/DeductionTrendChart";

type DeductionSummary = {
  deductionByEmployee: DeductionByEmployee[];
  deductionBreakdown: DeductionBreakdownItem[];
  employerCostBreakdown: EmployerCostBreakdownItem[];
};

export default function DeductionSummaryPage() {
  const picker = useReportMonth();
  const { data, isPending, refetch } = useReport<DeductionSummary>(
    ["deduction-summary", picker.yearMonth],
    `/api/payroll-report/deductions-summary?month=${picker.yearMonth}`,
  );

  return (
    <>
      <PageHeader title="Deductions" description="What was deducted from pay, by month and by employee.">
        <ReportMonthPicker {...picker} />
        <ExportMenu
          exportPath="/api/payroll-report/gen-employee-deductions"
          query={{ month: picker.yearMonth }}
        />
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[480px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Deductions didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          <DeductionTrendChart
            deductionBreakdown={data.deductionBreakdown}
            employerCostBreakdown={data.employerCostBreakdown}
          />
          <DeductionByEmployeeTable data={data.deductionByEmployee} />
        </>
      )}
    </>
  );
}
