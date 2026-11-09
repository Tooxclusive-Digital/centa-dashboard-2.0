"use client";

import { useState } from "react";

import { ReportDownloadButton } from "@/features/reports/ui/report-download-button";
import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import SalaryOverview, { type SalaryData } from "./_components/SalaryOverview";

export default function SalaryReportPage() {
  const { data, isPending, refetch } = useReport<{ salaryInsights: SalaryData }>(
    ["analytics-report"],
    "/api/payroll-report/analytics-report",
  );
  const [picked, setPicked] = useState<string | null>(null);

  const months = Array.from(
    new Set((data?.salaryInsights.breakdown ?? []).map((row) => row.payrollMonth.slice(0, 7))),
  )
    .sort()
    .reverse();
  const month = picked ?? months[0] ?? "";

  return (
    <>
      <PageHeader title="Salary report" description="Pay by employee, salary bands and spend by department.">
        {month ? (
          <ReportDownloadButton
            path={`/api/payroll-report/gen-cost-by-department?month=${month}`}
            label="Export cost by department"
          />
        ) : null}
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[480px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="The salary report didn’t load." onRetry={() => refetch()} />
      ) : (
        <SalaryOverview data={data.salaryInsights} months={months} month={month} onMonthChange={setPicked} />
      )}
    </>
  );
}
