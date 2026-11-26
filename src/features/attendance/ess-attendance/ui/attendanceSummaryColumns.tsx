import type { ColumnDef } from "@tanstack/react-table";
import { differenceInMinutes } from "date-fns";

import { safeFormatTime } from "@/features/attendance/core/ui/attendance-columns";
import { AttendanceDayStatus } from "@/shared/ui/attendance-status-badge";
import { formatDay } from "@/app/dashboard/performance/_components/detail-row";

import type { AttendanceRecord } from "../types/employee-attendance.types";

export function workedTime({ checkInTime, checkOutTime, date }: AttendanceRecord) {
  if (!checkInTime || !checkOutTime || !date) return "--";
  const start = new Date(`${date}T${checkInTime}`);
  const end = new Date(`${date}T${checkOutTime}`);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return "--";
  const minutes = differenceInMinutes(end, start);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export const attendanceSummaryColumns: ColumnDef<AttendanceRecord>[] = [
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ row }) => <span className="font-semibold text-ink">{formatDay(row.original.date)}</span>,
  },
  {
    accessorKey: "checkInTime",
    header: "Check in",
    cell: ({ row }) => safeFormatTime(row.original.checkInTime, "h:mm a"),
  },
  {
    accessorKey: "checkOutTime",
    header: "Check out",
    cell: ({ row }) => safeFormatTime(row.original.checkOutTime, "h:mm a"),
  },
  {
    id: "totalWorked",
    header: "Worked",
    cell: ({ row }) => workedTime(row.original),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <AttendanceDayStatus status={row.original.status} halfDay={row.original.isHalfDay} />
    ),
  },
];
