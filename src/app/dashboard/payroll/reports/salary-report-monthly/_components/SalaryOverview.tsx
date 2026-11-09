"use client";

import { EmployeeSalaryBreakdown, type SalaryRow } from "./EmployeeSalaryBreakdown";
import { SalaryDistribution } from "./EmployeeSalaryStats";

export type SalaryData = {
  breakdown: SalaryRow[];
  stats: { avgSalary: number; highestPaid: number; lowestPaid: number };
  distribution: { salaryRange: string; count: number }[];
  byDepartment: { totalNetSalary: string; departmentName: string }[];
};

export default function SalaryOverview({
  data,
  months,
  month,
  onMonthChange,
}: {
  data: SalaryData;
  months: string[];
  month: string;
  onMonthChange: (month: string) => void;
}) {
  return (
    <>
      <SalaryDistribution
        salaryStats={data.stats}
        salaryDistribution={data.distribution}
        spendByDepartment={data.byDepartment}
      />
      <EmployeeSalaryBreakdown
        data={data.breakdown}
        months={months}
        month={month}
        onMonthChange={onMonthChange}
      />
    </>
  );
}
