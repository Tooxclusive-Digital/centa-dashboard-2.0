"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";

import { safeFormatTime } from "@/features/attendance/core/ui/attendance-columns";
import { Avatars } from "@/shared/ui/avatars";
import { DataTable } from "@/shared/ui/data-table";
import { UserIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import type { ShiftBreakdownRow } from "@/types/shift.type";

const missed = (row: ShiftBreakdownRow) =>
  Math.max(Number(row.daysScheduled) - Number(row.daysPresent), 0);

const columns: ColumnDef<ShiftBreakdownRow>[] = [
  {
    accessorKey: "employeeName",
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <Avatars name={row.original.employeeName} size="sm" />
        <div className="min-w-0">
          <p className="truncate font-semibold capitalize text-ink">{row.original.employeeName}</p>
          {row.original.locationName ? (
            <p className="truncate text-[13px] text-ink-3">{row.original.locationName}</p>
          ) : null}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "shiftName",
    header: ({ column }) => <SortHeader column={column} label="Shift" />,
    cell: ({ row }) => (
      <div>
        <p className="font-medium capitalize text-ink">{row.original.shiftName}</p>
        <p className="text-[13px] text-ink-3">
          {safeFormatTime(row.original.startTime, "h:mm a")} –{" "}
          {safeFormatTime(row.original.endTime, "h:mm a")}
        </p>
      </div>
    ),
  },
  {
    id: "daysScheduled",
    accessorFn: (row) => Number(row.daysScheduled),
    header: ({ column }) => <SortHeader column={column} label="Rostered" />,
    cell: ({ row }) => <span className="tabular-nums">{Number(row.original.daysScheduled)}</span>,
  },
  {
    id: "daysPresent",
    accessorFn: (row) => Number(row.daysPresent),
    header: ({ column }) => <SortHeader column={column} label="Present" />,
    cell: ({ row }) => <span className="tabular-nums">{Number(row.original.daysPresent)}</span>,
  },
  {
    id: "missed",
    accessorFn: missed,
    header: ({ column }) => <SortHeader column={column} label="Missed" />,
    cell: ({ row }) => <span className="tabular-nums">{missed(row.original)}</span>,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[
          {
            label: "View attendance",
            icon: UserIcon,
            href: `/dashboard/employees/${row.original.employeeId}?tab=attendance`,
          },
        ]}
      />
    ),
  },
];

export function ShiftBreakdownTable({
  data,
  toolbarLeft,
}: {
  data: ShiftBreakdownRow[];
  toolbarLeft?: React.ReactNode;
}) {
  return (
    <DataTable
      columns={columns}
      data={data}
      filterKey="employeeName"
      filterPlaceholder="Search by employee"
      toolbarLeft={toolbarLeft}
    />
  );
}
