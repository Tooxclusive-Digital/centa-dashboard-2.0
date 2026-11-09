import type { ColumnDef } from "@tanstack/react-table";

import { Avatars } from "@/shared/ui/avatars";
import { SortHeader } from "@/shared/ui/sort-header";

export type LeaveBalanceRow = {
  employeeId: string;
  employeeName: string;
  leaveTypeName: string;
  year: number;
  entitlement: string;
  used: string;
  balance: string;
};

function daysColumn(key: "entitlement" | "used" | "balance", label: string): ColumnDef<LeaveBalanceRow> {
  return {
    id: key,
    accessorFn: (row) => Number(row[key] ?? 0),
    header: () => <div className="text-right">{label}</div>,
    cell: ({ getValue }) => <div className="text-right tabular-nums">{getValue<number>()}</div>,
  };
}

export const leaveBalanceColumns: ColumnDef<LeaveBalanceRow>[] = [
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
  {
    accessorKey: "leaveTypeName",
    header: ({ column }) => <SortHeader column={column} label="Type" />,
    cell: ({ row }) => <span className="capitalize">{row.original.leaveTypeName}</span>,
  },
  { accessorKey: "year", header: ({ column }) => <SortHeader column={column} label="Year" /> },
  daysColumn("entitlement", "Entitlement"),
  daysColumn("used", "Used"),
  daysColumn("balance", "Days left"),
];
