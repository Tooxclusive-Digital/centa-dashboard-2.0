"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { format, parse } from "date-fns";

import { moneyColumn } from "@/features/reports/ui/report-columns";
import { DataTable } from "@/shared/ui/data-table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

export type SalaryRow = {
  employeeId: string;
  employeeName: string;
  payrollMonth: string;
  grossSalary: string | number;
  netSalary: string | number;
  deductions: string | number;
  bonuses: string | number;
  paymentStatus: string;
};

const columns: ColumnDef<SalaryRow>[] = [
  {
    accessorKey: "employeeName",
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    cell: ({ row }) => <span className="font-medium capitalize text-ink">{row.original.employeeName}</span>,
  },
  moneyColumn<SalaryRow>("grossSalary", "Gross"),
  moneyColumn<SalaryRow>("netSalary", "Net"),
  moneyColumn<SalaryRow>("deductions", "Deductions"),
  moneyColumn<SalaryRow>("bonuses", "Bonuses"),
  {
    accessorKey: "paymentStatus",
    header: "Payment",
    cell: ({ row }) => (
      <StatusBadge status={row.original.paymentStatus as StatusBadgeProps["status"]} />
    ),
  },
];

export function EmployeeSalaryBreakdown({
  data,
  months,
  month,
  onMonthChange,
}: {
  data: SalaryRow[];
  months: string[];
  month: string;
  onMonthChange: (month: string) => void;
}) {
  const router = useRouter();
  const rows = useMemo(
    () => data.filter((row) => row.payrollMonth.slice(0, 7) === month),
    [data, month],
  );

  return (
    <section>
      <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">By employee</h2>
      <DataTable
        columns={columns}
        data={rows}
        filterKey="employeeName"
        filterPlaceholder="Search employees"
        onRowClick={(row) => router.push(`/dashboard/employees/${row.employeeId}?tab=payroll`)}
        toolbarLeft={
          <Select value={month} onValueChange={onMonthChange}>
            <SelectTrigger className="w-[180px]" aria-label="Payroll month">
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              {months.map((key) => (
                <SelectItem key={key} value={key}>
                  {format(parse(key, "yyyy-MM", new Date()), "MMMM yyyy")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
    </section>
  );
}
