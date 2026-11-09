"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { ExportMenu } from "@/shared/ui/export-menu";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import YtdCard, { type Totals } from "./_components/YtdCard";
import { YtdEmployeeTable, type YtdEmployee } from "./_components/YtdEmployeeTable";

type Analytics = { ytdData: { totals: Totals; employees: YtdEmployee[] } };

export default function YtdReportPage() {
  const { data, isPending, refetch } = useReport<Analytics>(
    ["analytics-report"],
    "/api/payroll-report/analytics-report",
  );

  return (
    <>
      <PageHeader title="Year to date" description="Payroll totals for the current year.">
        <ExportMenu exportPath="/api/payroll-report/gen-company-ytd" query={{}} />
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[320px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Year-to-date totals didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          <YtdCard totals={data.ytdData.totals} />
          <YtdEmployeeTable data={data.ytdData.employees} />
        </>
      )}
    </>
  );
}
