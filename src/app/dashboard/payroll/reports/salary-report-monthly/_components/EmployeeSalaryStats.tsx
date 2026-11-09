"use client";

import { RankedBars, ReportBarChart, SINGLE_COLOR } from "@/features/reports/ui/report-charts";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { StatTile } from "@/shared/ui/stat-tile";
import { formatCurrency } from "@/shared/utils/formatCurrency";

const SALARY_RANGES = [
  "Below 50K",
  "50K - 100K",
  "100K - 200K",
  "200K - 500K",
  "500K - 1M",
  "Above 1M",
];

const SERIES = [{ key: "employees", label: "Employees", color: SINGLE_COLOR }] as const;

export function SalaryDistribution({
  salaryStats,
  salaryDistribution,
  spendByDepartment,
}: {
  salaryStats: { avgSalary: number; highestPaid: number; lowestPaid: number };
  salaryDistribution: { salaryRange: string; count: number }[];
  spendByDepartment: { totalNetSalary: string; departmentName: string }[];
}) {
  const rows = SALARY_RANGES.map((range) => ({
    label: range,
    title: range,
    employees: Number(salaryDistribution.find((entry) => entry.salaryRange === range)?.count ?? 0),
  }));

  const tiles = [
    { label: "Average salary", value: salaryStats?.avgSalary },
    { label: "Highest paid", value: salaryStats?.highestPaid },
    { label: "Lowest paid", value: salaryStats?.lowestPaid },
  ];

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
        {tiles.map((tile) => (
          <StatTile key={tile.label} label={tile.label} value={formatCurrency(Number(tile.value ?? 0))} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12">
        <DashboardCard
          title="Salary bands"
          description="Employees in each salary range"
          className="xl:col-span-7"
        >
          {rows.some((row) => row.employees) ? (
            <ReportBarChart
              name="Employees by salary range"
              rows={rows}
              series={SERIES}
              formatValue={(value) => value.toLocaleString("en-NG")}
              formatTick={(value) => value.toLocaleString("en-NG")}
            />
          ) : (
            <EmptyNote>Appears after your first pay run.</EmptyNote>
          )}
        </DashboardCard>

        <DashboardCard
          title="Net pay by department"
          description="All pay runs to date"
          className="xl:col-span-5"
        >
          {spendByDepartment.length ? (
            <RankedBars
              rows={spendByDepartment.map((department) => ({
                label: department.departmentName.trim(),
                value: Number(department.totalNetSalary),
              }))}
            />
          ) : (
            <EmptyNote>Appears after your first pay run.</EmptyNote>
          )}
        </DashboardCard>
      </div>
    </>
  );
}
