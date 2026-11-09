import { format, parse } from "date-fns";

import { DetailRow } from "@/app/dashboard/performance/_components/detail-row";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import type { payrollOverview } from "@/types/analytics.type";

function changeLabel(current: number, previous: number | undefined) {
  if (!previous) return null;
  const change = ((current - previous) / previous) * 100;
  return `${change > 0 ? "+" : change < 0 ? "−" : ""}${Math.abs(change).toFixed(1)}%`;
}

function Line({
  label,
  current,
  previous,
}: {
  label: string;
  current: string;
  previous: string | undefined;
}) {
  const value = Number(current);
  const change = changeLabel(value, previous === undefined ? undefined : Number(previous));
  return (
    <DetailRow label={label}>
      <span className="tabular-nums">{formatCurrency(value)}</span>
      {change ? (
        <span className="ml-2 text-[13px] font-normal tabular-nums text-ink-3">{change}</span>
      ) : null}
    </DetailRow>
  );
}

export function LatestPayrollCard({
  latest,
  previous,
  className,
}: {
  latest: payrollOverview | undefined;
  previous: payrollOverview | undefined;
  className?: string;
}) {
  if (!latest) {
    return (
      <DashboardCard title="Latest pay run" className={className}>
        <EmptyNote>Appears after your first pay run.</EmptyNote>
      </DashboardCard>
    );
  }

  const month = format(parse(latest.payrollMonth.slice(0, 7), "yyyy-MM", new Date()), "MMMM yyyy");
  const people = `${latest.employeeCount} ${latest.employeeCount === 1 ? "employee" : "employees"}`;

  return (
    <DashboardCard
      title="Latest pay run"
      description={previous ? `${month}, ${people}, change on the run before` : `${month}, ${people}`}
      className={className}
    >
      <dl>
        <Line label="Net pay" current={latest.totalNetSalary} previous={previous?.totalNetSalary} />
        <Line label="Deductions" current={latest.totalDeductions} previous={previous?.totalDeductions} />
        <Line label="Payroll cost" current={latest.totalPayrollCost} previous={previous?.totalPayrollCost} />
      </dl>
    </DashboardCard>
  );
}
