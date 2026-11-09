"use client";

import {
  CATEGORY_COLORS,
  ChartKey,
  ReportBarChart,
  rollingMonths,
} from "@/features/reports/ui/report-charts";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import type { DeductionBreakdownItem, EmployerCostBreakdownItem } from "@/types/deduction.type";

const SERIES = [
  { key: "paye", label: "PAYE", color: CATEGORY_COLORS[0] },
  { key: "pension", label: "Pension", color: CATEGORY_COLORS[2] },
  { key: "nhf", label: "NHF", color: CATEGORY_COLORS[1] },
  { key: "custom", label: "Voluntary", color: CATEGORY_COLORS[3] },
] as const;

export function DeductionTrendChart({
  deductionBreakdown,
  employerCostBreakdown,
}: {
  deductionBreakdown: DeductionBreakdownItem[];
  employerCostBreakdown: EmployerCostBreakdownItem[];
}) {
  const deductions = new Map(deductionBreakdown.map((d) => [d.payrollMonth.slice(0, 7), d]));
  const costs = new Map(employerCostBreakdown.map((c) => [c.payrollMonth.slice(0, 7), c]));

  const rows = rollingMonths().map((month) => {
    const deduction = deductions.get(month.key);
    const cost = costs.get(month.key);
    return {
      ...month,
      paye: Number(deduction?.paye ?? 0),
      pension: Number(deduction?.pension ?? 0),
      nhf: Number(deduction?.nhf ?? 0),
      custom: Number(deduction?.custom ?? 0),
      gross: Number(cost?.gross ?? 0),
      employerPension: Number(cost?.employerPension ?? 0),
      totalCost: Number(cost?.totalCost ?? 0),
    };
  });

  return (
    <DashboardCard
      title="Deductions by month"
      description="Last 12 months"
      action={<ChartKey series={SERIES} />}
    >
      {rows.some((row) => row.paye || row.pension || row.nhf || row.custom) ? (
        <ReportBarChart
          name="Monthly deductions by type"
          rows={rows}
          series={SERIES}
          stacked
          height={300}
          extraTooltipRows={(row) => [
            { label: "Employer pension", value: formatCurrency(row.employerPension) },
            { label: "Gross salary", value: formatCurrency(row.gross) },
            { label: "Total cost", value: formatCurrency(row.totalCost) },
          ]}
        />
      ) : (
        <EmptyNote>Appears after your first pay run.</EmptyNote>
      )}
    </DashboardCard>
  );
}
