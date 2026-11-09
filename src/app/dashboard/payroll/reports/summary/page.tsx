"use client";

import {
  PayrollCostChart,
  type CostTrendEntry,
} from "@/features/payroll/core/ui/overview/payroll-cost-chart";
import { PayrollSchedule } from "@/features/payroll/core/ui/payroll-schedule";
import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import type { payrollOverview } from "@/types/analytics.type";
import type { EmployeeDetail } from "@/types/payRunDetails";

import { LatestPayrollCard } from "./_components/LatestPayrollCard";

type Analytics = { summary: payrollOverview[] };
type Preview = { payrollSummary: EmployeeDetail[] };

/** A month can hold more than one run, so runs are added up per month. */
function toTrend(summary: payrollOverview[]): CostTrendEntry[] {
  const months = new Map<string, { net: number; deductions: number; bonuses: number; cost: number }>();
  for (const run of summary) {
    const key = run.payrollMonth.slice(0, 7);
    const total = months.get(key) ?? { net: 0, deductions: 0, bonuses: 0, cost: 0 };
    total.net += Number(run.totalNetSalary);
    total.deductions += Number(run.totalDeductions);
    total.bonuses += Number(run.totalBonuses ?? 0);
    total.cost += Number(run.totalPayrollCost);
    months.set(key, total);
  }
  return Array.from(months, ([month, total]) => ({
    month,
    monthNet: total.net,
    monthDeductions: total.deductions,
    monthBonuses: total.bonuses,
    monthCost: total.cost,
  }));
}

export default function PayrollHistoryPage() {
  const analytics = useReport<Analytics>(["analytics-report"], "/api/payroll-report/analytics-report");
  const preview = useReport<Preview>(["payroll", "preview"], "/api/payroll-report/payroll-preview");

  const runs = preview.data?.payrollSummary?.filter(
    (run) => run.paymentStatus === "in-progress" || run.paymentStatus === "paid",
  );

  return (
    <>
      <PageHeader title="Payroll history" description="Every pay run, with its cost and status." />

      {analytics.isPending ? (
        <Skeleton className="h-[352px] rounded-2xl" />
      ) : !analytics.data ? (
        <LoadError message="Payroll totals didn’t load." onRetry={() => analytics.refetch()} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12">
          <PayrollCostChart trend={toTrend(analytics.data.summary)} className="xl:col-span-8" />
          <LatestPayrollCard
            latest={analytics.data.summary[0]}
            previous={analytics.data.summary[1]}
            className="xl:col-span-4"
          />
        </div>
      )}

      <section>
        <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">Pay runs</h2>
        {preview.isPending ? (
          <Skeleton className="mt-5 h-[280px] rounded-2xl" />
        ) : !preview.data ? (
          <div className="mt-5">
            <LoadError message="Pay runs didn’t load." onRetry={() => preview.refetch()} />
          </div>
        ) : (
          <PayrollSchedule data={runs} />
        )}
      </section>
    </>
  );
}
