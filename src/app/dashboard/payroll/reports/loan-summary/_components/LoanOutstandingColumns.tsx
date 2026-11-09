"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { moneyColumn } from "@/features/reports/ui/report-columns";
import { Avatars } from "@/shared/ui/avatars";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

export interface LoanOutstandingRow {
  employeeId: string;
  employeeName: string;
  totalLoanAmount: string;
  totalRepaid: string;
  outstanding: string;
  status: string;
}

export const LoanOutstandingColumns: ColumnDef<LoanOutstandingRow>[] = [
  {
    accessorKey: "employeeName",
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    cell: ({ row }) => (
      <div className="flex items-center gap-2.5">
        {Avatars({ name: row.original.employeeName })}
        <span className="font-medium capitalize text-ink">{row.original.employeeName}</span>
      </div>
    ),
  },
  moneyColumn<LoanOutstandingRow>("totalLoanAmount", "Total loan"),
  moneyColumn<LoanOutstandingRow>("totalRepaid", "Repaid"),
  moneyColumn<LoanOutstandingRow>("outstanding", "Outstanding"),
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status as StatusBadgeProps["status"]} />,
  },
];
