"use client";

import { format } from "date-fns";

import { CATEGORY_COLORS, ChartKey, ReportBarChart } from "@/features/reports/ui/report-charts";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";

export type MonthlySummary = {
  year: string;
  month: string;
  status: string;
  totalLoanAmount: string;
  totalRepaid: string;
  totalOutstanding: string;
};

const SERIES = [
  { key: "issued", label: "Issued", color: CATEGORY_COLORS[0] },
  { key: "repaid", label: "Repaid", color: CATEGORY_COLORS[2] },
  { key: "outstanding", label: "Outstanding", color: CATEGORY_COLORS[1] },
] as const;

export function LoanMonthlySummaryChart({ data }: { data: MonthlySummary[] }) {
  const year = new Date().getFullYear();

  const rows = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(year, index, 1);
    const records = data.filter(
      (item) => Number(item.year) === year && Number(item.month) === index + 1,
    );
    const total = (pick: (item: MonthlySummary) => string) =>
      records.reduce((sum, item) => sum + Number(pick(item) ?? 0), 0);
    return {
      label: format(date, "MMM"),
      title: format(date, "MMMM yyyy"),
      issued: total((item) => item.totalLoanAmount),
      repaid: total((item) => item.totalRepaid),
      outstanding: total((item) => item.totalOutstanding),
    };
  });

  return (
    <DashboardCard
      title="Loans by month"
      description={String(year)}
      action={<ChartKey series={SERIES} />}
    >
      {rows.some((row) => row.issued || row.repaid || row.outstanding) ? (
        <ReportBarChart name={`Loans by month in ${year}`} rows={rows} series={SERIES} height={300} />
      ) : (
        <EmptyNote>No loans this year.</EmptyNote>
      )}
    </DashboardCard>
  );
}
