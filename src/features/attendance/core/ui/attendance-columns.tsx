"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";

import type { AttendanceSummaryItem } from "@/features/attendance/core/types/attendance.type";
import { AttendanceDayStatus } from "@/shared/ui/attendance-status-badge";
import { Avatars } from "@/shared/ui/avatars";
import { SortHeader } from "@/shared/ui/sort-header";
import { UserIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { formatToDisplay } from "@/shared/utils/formatToDisplay";

export function safeFormatTime(
  value?: string | Date | null,
  fmt = "hh:mm a",
  fallback = "--",
) {
  if (!value) return fallback;

  if (value instanceof Date) {
    if (isNaN(value.getTime())) return fallback;
    return format(value, fmt);
  }

  if (typeof value === "string") {
    if (value.includes("T")) {
      const d = new Date(value);
      if (!isNaN(d.getTime())) return format(d, fmt);
    }

    const m = value.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (m) {
      let hours = Number(m[1]);
      const minutes = m[2];

      const isPM = hours >= 12;
      hours = hours % 12;
      if (hours === 0) hours = 12;

      const hh = fmt.includes("hh")
        ? String(hours).padStart(2, "0")
        : String(hours);
      const mm = minutes;

      return `${hh}:${mm} ${isPM ? "PM" : "AM"}`;
    }
  }

  return fallback;
}

export const attendanceColumns: ColumnDef<AttendanceSummaryItem>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <Avatars name={row.original.name} size="sm" />
        <div className="min-w-0">
          <p className="truncate font-semibold capitalize text-ink">{row.original.name}</p>
          <p className="truncate text-[13px] text-ink-3">{row.original.employeeNumber}</p>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "department",
    header: ({ column }) => <SortHeader column={column} label="Department" />,
    cell: ({ row }) => <span className="capitalize">{row.original.department}</span>,
  },
  {
    id: "checkInTime",
    accessorKey: "checkInTime",
    header: ({ column }) => <SortHeader column={column} label="Check in" />,
    sortingFn: (rowA, rowB) => {
      const a = rowA.original.checkInTime;
      const b = rowB.original.checkInTime;

      // nulls last
      if (!a && !b) return 0;
      if (!a) return 1;
      if (!b) return -1;

      const toMinutes = (t: string) => {
        const [h, m] = t.split(":").map(Number);
        return h * 60 + m;
      };

      return toMinutes(a) - toMinutes(b);
    },
    cell: ({ row }) => safeFormatTime(row.original.checkInTime, "h:mm a"),
  },
  {
    accessorKey: "checkOutTime",
    header: "Check out",
    cell: ({ row }) => safeFormatTime(row.original.checkOutTime, "h:mm a"),
  },
  {
    accessorKey: "totalWorkedMinutes",
    header: ({ column }) => <SortHeader column={column} label="Worked" />,
    cell: ({ row }) => {
      const minutes = row.original.totalWorkedMinutes;
      return minutes ? formatToDisplay(minutes) : "--";
    },
  },
  {
    accessorKey: "status",
    header: ({ column }) => <SortHeader column={column} label="Status" />,
    cell: ({ row }) => (
      <AttendanceDayStatus status={row.original.status} halfDay={row.original.isHalfDay} />
    ),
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
