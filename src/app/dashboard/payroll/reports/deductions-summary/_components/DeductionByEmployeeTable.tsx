"use client";

import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";

import { moneyColumn } from "@/features/reports/ui/report-columns";
import { DataTable } from "@/shared/ui/data-table";
import { SortHeader } from "@/shared/ui/sort-header";

export type DeductionByEmployee = {
  employeeId: string;
  employeeName: string;
  paye: number;
  pension: number;
  nhf: number;
  salaryAdvance: number;
  voluntary: number;
  total: number;
};

const columns: ColumnDef<DeductionByEmployee>[] = [
  {
    accessorKey: "employeeName",
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    cell: ({ row }) => <span className="font-medium capitalize text-ink">{row.original.employeeName}</span>,
  },
  moneyColumn<DeductionByEmployee>("paye", "PAYE"),
  moneyColumn<DeductionByEmployee>("pension", "Pension"),
  moneyColumn<DeductionByEmployee>("nhf", "NHF"),
  moneyColumn<DeductionByEmployee>("salaryAdvance", "Salary advance"),
  moneyColumn<DeductionByEmployee>("voluntary", "Voluntary"),
  moneyColumn<DeductionByEmployee>("total", "Total"),
];

export function DeductionByEmployeeTable({ data }: { data: DeductionByEmployee[] }) {
  const router = useRouter();
  return (
    <section>
      <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">By employee</h2>
      <DataTable
        columns={columns}
        data={data}
        filterKey="employeeName"
        filterPlaceholder="Search employees"
        onRowClick={(row) => router.push(`/dashboard/employees/${row.employeeId}?tab=payroll`)}
      />
    </section>
  );
}
