"use client";

import {
  CATEGORY_COLORS,
  ChartKey,
  ReportBarChart,
  rollingMonths,
} from "@/features/reports/ui/report-charts";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { formatCurrency } from "@/shared/utils/formatCurrency";

export type CostTrendEntry = {
  month: string;
  monthNet: string | number;
  monthDeductions: string | number;
  monthBonuses: string | number;
  monthCost: string | number;
};

const SERIES = [
  { key: "net", label: "Net pay", color: CATEGORY_COLORS[0] },
  { key: "deductions", label: "Deductions", color: CATEGORY_COLORS[2] },
] as const;

export function PayrollCostChart({
  trend,
  className,
}: {
  trend: CostTrendEntry[];
  className?: string;
}) {
  const byMonth = new Map(trend.map((entry) => [entry.month, entry]));
  const rows = rollingMonths().map((month) => {
    const entry = byMonth.get(month.key);
    return {
      ...month,
      net: Number(entry?.monthNet ?? 0),
      deductions: Number(entry?.monthDeductions ?? 0),
      bonuses: Number(entry?.monthBonuses ?? 0),
      cost: Number(entry?.monthCost ?? 0),
    };
  });

  return (
    <DashboardCard
      title="Payroll by month"
      description="Net pay and deductions, last 12 months"
      className={className}
      action={<ChartKey series={SERIES} />}
    >
      {rows.some((row) => row.net || row.deductions) ? (
        <ReportBarChart
          name="Monthly payroll, net pay and deductions"
          rows={rows}
          series={SERIES}
          stacked
          extraTooltipRows={(row) => [
            { label: "Bonuses", value: formatCurrency(row.bonuses) },
            { label: "Total cost", value: formatCurrency(row.cost) },
          ]}
        />
      ) : (
        <EmptyNote>Appears after your first pay run.</EmptyNote>
      )}
    </DashboardCard>
  );
}
