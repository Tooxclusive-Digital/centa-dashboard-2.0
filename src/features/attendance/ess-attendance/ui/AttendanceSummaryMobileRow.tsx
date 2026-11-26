"use client";

import { format, parseISO } from "date-fns";

import { safeFormatTime } from "@/features/attendance/core/ui/attendance-columns";
import { AttendanceDayStatus } from "@/shared/ui/attendance-status-badge";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileRow } from "@/shared/ui/mobile-row";

import type { AttendanceRecord } from "../types/employee-attendance.types";
import { workedTime } from "./attendanceSummaryColumns";

export function AttendanceSummaryMobileRow({ row }: DataTableMobileRowProps<AttendanceRecord>) {
  const record = row.original;

  return (
    <MobileRow
      title={record.date ? format(parseISO(record.date), "EEE d MMM") : "–"}
      subtitle={`${safeFormatTime(record.checkInTime, "h:mm a")} – ${safeFormatTime(record.checkOutTime, "h:mm a")}`}
      trailing={<AttendanceDayStatus status={record.status} halfDay={record.isHalfDay} />}
      details={[{ label: "Worked", value: workedTime(record) }]}
    />
  );
}
