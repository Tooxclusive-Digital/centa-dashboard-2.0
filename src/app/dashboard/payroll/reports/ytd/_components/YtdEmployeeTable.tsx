"use client";

import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";

import { moneyColumn } from "@/features/reports/ui/report-columns";
import { DataTable } from "@/shared/ui/data-table";
import { SortHeader } from "@/shared/ui/sort-header";

export type YtdEmployee = {
  employeeId: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  gross_salary_ytd: number;
  net_salary_ytd: number;
  paye_tax_ytd: number;
  pension_contribution_ytd: number;
  employer_pension_contribution_ytd: number;
  nhf_contribution_ytd: number;
};

const columns: ColumnDef<YtdEmployee>[] = [
  { accessorKey: "employeeNumber", header: "Employee ID" },
  {
    id: "name",
    accessorFn: (row) => `${row.firstName} ${row.lastName}`,
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    cell: ({ getValue }) => <span className="font-medium capitalize text-ink">{getValue<string>()}</span>,
  },
  moneyColumn<YtdEmployee>("gross_salary_ytd", "Gross"),
  moneyColumn<YtdEmployee>("net_salary_ytd", "Net"),
  moneyColumn<YtdEmployee>("paye_tax_ytd", "PAYE"),
  moneyColumn<YtdEmployee>("pension_contribution_ytd", "Employee pension"),
  moneyColumn<YtdEmployee>("employer_pension_contribution_ytd", "Employer pension"),
  moneyColumn<YtdEmployee>("nhf_contribution_ytd", "NHF"),
];

export function YtdEmployeeTable({ data = [] }: { data: YtdEmployee[] }) {
  const router = useRouter();
  return (
    <section>
      <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">By employee</h2>
      <DataTable
        columns={columns}
        data={data}
        filterKey="name"
        filterPlaceholder="Search employees"
        onRowClick={(row) => router.push(`/dashboard/employees/${row.employeeId}?tab=payroll`)}
      />
    </section>
  );
}
