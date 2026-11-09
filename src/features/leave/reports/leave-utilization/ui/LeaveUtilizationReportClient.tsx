"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { RankedBars } from "@/features/reports/ui/report-charts";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

type Utilization = {
  leaveUtilization: { leaveType: string; totalLeaveDays: string }[];
  departmentUsage: { departmentName: string; totalLeaveDays: string }[];
};

const formatDays = (value: number) =>
  `${value.toLocaleString("en-NG", { maximumFractionDigits: 1 })} ${value === 1 ? "day" : "days"}`;

function UsageCard({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: number }[];
}) {
  return (
    <DashboardCard title={title} description="Days requested to date">
      {rows.length ? (
        <RankedBars rows={rows} formatValue={formatDays} />
      ) : (
        <EmptyNote>Appears after the first leave request.</EmptyNote>
      )}
    </DashboardCard>
  );
}

export default function LeaveUtilizationReportClient() {
  const { data, isPending, refetch } = useReport<Utilization>(
    ["leave-utils-report"],
    "/api/leave-reports/utilization-report?groupBy=year",
  );

  return (
    <>
      <PageHeader title="Leave utilization" description="Where leave days are going, by type and department." />

      {isPending ? (
        <Skeleton className="h-[320px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="The utilization report didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-2">
          <UsageCard
            title="By leave type"
            rows={data.leaveUtilization.map((row) => ({
              label: row.leaveType,
              value: Number(row.totalLeaveDays),
            }))}
          />
          <UsageCard
            title="By department"
            rows={data.departmentUsage.map((row) => ({
              label: row.departmentName,
              value: Number(row.totalLeaveDays),
            }))}
          />
        </div>
      )}
    </>
  );
}
