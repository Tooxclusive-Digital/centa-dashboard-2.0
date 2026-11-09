"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { ReportDownloadButton } from "@/features/reports/ui/report-download-button";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import CompanyVarianceTable, { type CompanyVariance } from "./_components/CompanyVarianceTable";
import EmployeeVarianceTable, { type EmployeeVariance } from "./_components/EmployeeVarianceTable";

type Variance = { company?: CompanyVariance; employees?: EmployeeVariance };

const EMPTY = { rows: [], columns: [] };

export default function PayrollVariancePage() {
  const { data, isPending, refetch } = useReport<Variance>(
    ["variance-report"],
    "/api/payroll-report/company-variance-report",
  );

  return (
    <>
      <PageHeader title="Payroll variance" description="How the latest pay run differs from the one before." />

      {isPending ? (
        <Skeleton className="h-[420px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="The variance report didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          <DashboardCard
            title="Company"
            action={
              data.company?.rows?.length ? (
                <ReportDownloadButton path="/api/payroll-report/gen-company-variance" />
              ) : undefined
            }
          >
            <CompanyVarianceTable data={data.company ?? EMPTY} />
          </DashboardCard>
          <DashboardCard
            title="By employee"
            action={
              data.employees?.rows?.length ? (
                <ReportDownloadButton path="/api/payroll-report/gen-employee-variance" />
              ) : undefined
            }
          >
            <EmployeeVarianceTable data={data.employees ?? EMPTY} />
          </DashboardCard>
        </>
      )}
    </>
  );
}
