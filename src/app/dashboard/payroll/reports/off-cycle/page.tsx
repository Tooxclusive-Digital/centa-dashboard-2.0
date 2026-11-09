"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import OffCyclePayrollReport, { type PayrollDashboardData } from "./_components/OffCyclePayrollReport";

export default function OffCycleReportPage() {
  const { data, isPending, refetch } = useReport<PayrollDashboardData>(
    ["off-cycle-report"],
    "/api/off-cycle-report/dashboard",
  );

  return (
    <>
      <PageHeader title="Off-cycle payroll" description="Payments made outside the regular pay run." />
      {isPending ? (
        <Skeleton className="h-[420px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="The off-cycle report didn’t load." onRetry={() => refetch()} />
      ) : (
        <OffCyclePayrollReport data={data} />
      )}
    </>
  );
}
