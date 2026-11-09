"use client";

import { format, parse } from "date-fns";

import { useReport } from "@/features/reports/hooks/use-report";
import {
  CATEGORY_COLORS,
  ChartKey,
  RankedBars,
  ReportBarChart,
} from "@/features/reports/ui/report-charts";
import { ReportMonthPicker, useReportMonth } from "@/features/reports/ui/report-month-picker";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { ExportMenu } from "@/shared/ui/export-menu";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { formatCurrency } from "@/shared/utils/formatCurrency";

type PayrollCost = {
  departmentCost: { departmentName: string; totalGross: string | number }[];
  payGroupCost: {
    payGroupName: string;
    totalGross: string | number;
    totalNet?: string | number;
  }[];
};

const SERIES = [
  { key: "net", label: "Net pay", color: CATEGORY_COLORS[0] },
  { key: "deductions", label: "Deductions", color: CATEGORY_COLORS[2] },
] as const;

export default function PayrollCostReport() {
  const picker = useReportMonth();
  const { yearMonth } = picker;
  const { data, isPending, refetch } = useReport<PayrollCost>(
    ["payroll-cost-report", yearMonth],
    `/api/payroll-report/payroll-cost?month=${yearMonth}`,
  );
  const period = format(parse(yearMonth, "yyyy-MM", new Date()), "MMMM yyyy");

  const payGroups = (data?.payGroupCost ?? []).map((group) => {
    const gross = Number(group.totalGross);
    const net = Number(group.totalNet ?? 0);
    return {
      label: group.payGroupName,
      title: group.payGroupName,
      net,
      deductions: Math.max(gross - net, 0),
      gross,
    };
  });

  return (
    <>
      <PageHeader title="Payroll cost" description="Gross pay by department and pay group.">
        <ReportMonthPicker {...picker} />
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[380px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Payroll cost didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12">
          <DashboardCard
            title="By department"
            description={`Gross pay, ${period}`}
            className="xl:col-span-5"
            action={
              <ExportMenu
                exportPath="/api/payroll-report/gen-cost-by-department"
                query={{ month: yearMonth }}
              />
            }
          >
            {data.departmentCost.length ? (
              <RankedBars
                rows={data.departmentCost.map((department) => ({
                  label: department.departmentName,
                  value: Number(department.totalGross),
                }))}
              />
            ) : (
              <EmptyNote>No payroll for {period}.</EmptyNote>
            )}
          </DashboardCard>

          <DashboardCard
            title="By pay group"
            description={`Net pay and deductions, ${period}`}
            className="xl:col-span-7"
            action={
              <div className="flex items-center gap-4">
                <ChartKey series={SERIES} />
                <ExportMenu
                  exportPath="/api/payroll-report/gen-cost-by-paygroup"
                  query={{ month: yearMonth }}
                />
              </div>
            }
          >
            {payGroups.length ? (
              <ReportBarChart
                name={`Pay group cost for ${period}`}
                rows={payGroups}
                series={SERIES}
                stacked
                extraTooltipRows={(row) => [{ label: "Gross", value: formatCurrency(row.gross) }]}
              />
            ) : (
              <EmptyNote>No payroll for {period}.</EmptyNote>
            )}
          </DashboardCard>
        </div>
      )}
    </>
  );
}
