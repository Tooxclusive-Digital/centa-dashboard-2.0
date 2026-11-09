"use client";

import { useMemo, useState } from "react";

import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { FilterPills, type FilterPill } from "@/shared/ui/filter-pills";

import { departmentRates, summarizeDay } from "../lib/timesheet-stats";
import type { AttendanceMetrics, AttendanceSummaryItem } from "../types/attendance.type";
import { attendanceColumns } from "./attendance-columns";
import { DayHero } from "./day-hero";
import { RateBars } from "./rate-bars";

type StatusValue = "all" | AttendanceSummaryItem["status"];

const MAX_DEPARTMENTS = 6;

export function Timesheet({
  date,
  isToday,
  rows,
  metrics,
}: {
  date: Date;
  isToday: boolean;
  rows: AttendanceSummaryItem[];
  metrics?: AttendanceMetrics;
}) {
  const [status, setStatus] = useState<StatusValue>("all");

  const summary = useMemo(() => summarizeDay(rows), [rows]);
  const departments = useMemo(() => departmentRates(rows), [rows]);
  const visible = status === "all" ? rows : rows.filter((row) => row.status === status);

  const filters: FilterPill<StatusValue>[] = [
    { value: "all", label: "All", count: rows.length },
    { value: "present", label: "Present", count: summary.present },
    { value: "late", label: "Late", count: summary.late },
    { value: "absent", label: "Absent", count: summary.absent },
    ...(summary.weekend
      ? [{ value: "weekend" as const, label: "Weekend", count: summary.weekend }]
      : []),
    ...(summary.holiday
      ? [{ value: "holiday" as const, label: "Holiday", count: summary.holiday }]
      : []),
    ...(summary.onLeave
      ? [{ value: "on_leave" as const, label: "On leave", count: summary.onLeave }]
      : []),
  ];

  return (
    <div>
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12">
        <DayHero
          date={date}
          isToday={isToday}
          summary={summary}
          metrics={metrics}
          className="xl:col-span-8"
        />
        <DashboardCard
          title="By department"
          description={
            departments.length > MAX_DEPARTMENTS
              ? `Clocked in, the ${MAX_DEPARTMENTS} lowest of ${departments.length}`
              : "Clocked in, lowest first"
          }
          className="xl:col-span-4"
        >
          {departments.length ? (
            <RateBars rows={departments.slice(0, MAX_DEPARTMENTS)} />
          ) : (
            <EmptyNote>Nobody was expected this day.</EmptyNote>
          )}
        </DashboardCard>
      </div>

      <DataTable
        columns={attendanceColumns}
        data={visible}
        defaultSorting={[{ id: "checkInTime", desc: false }]}
        filterKey="name"
        filterPlaceholder="Search by employee"
        toolbarLeft={<FilterPills value={status} onChange={setStatus} options={filters} label="Filter by status" />}
      />
    </div>
  );
}
