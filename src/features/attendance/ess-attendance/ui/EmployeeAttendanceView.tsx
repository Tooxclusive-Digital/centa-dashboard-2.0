"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";

import { summarizeDay } from "@/features/attendance/core/lib/timesheet-stats";
import { DayHero } from "@/features/attendance/core/ui/day-hero";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { FilterPills, type FilterPill } from "@/shared/ui/filter-pills";
import { ChevronLeftIcon, ChevronRightIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { useEmployeeAttendanceMonth } from "../hooks/use-employee-attendance-month";
import type { AttendanceRecord } from "../types/employee-attendance.types";
import { AttendanceSummaryMobileRow } from "./AttendanceSummaryMobileRow";
import { attendanceSummaryColumns } from "./attendanceSummaryColumns";
import { MyCorrections, RequestCorrectionButton } from "./timesheet-correction";

type StatusValue = "all" | AttendanceRecord["status"];

/** The dashboard timesheet's layout, for one person across a month. */
export function EmployeeAttendanceView() {
  const { currentDate, handlePrevMonth, handleNextMonth, isThisMonth, monthData, isPending, refetch } =
    useEmployeeAttendanceMonth();
  const [status, setStatus] = useState<StatusValue>("all");

  const summary = useMemo(() => summarizeDay(monthData ?? []), [monthData]);
  const rows = monthData ?? [];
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
    ...(summary.dayOff
      ? [{ value: "day_off" as const, label: "Day off", count: summary.dayOff }]
      : []),
  ];

  return (
    <>
      <PageHeader title="Timesheet" description="Your clock-ins, lateness and absences.">
        <RequestCorrectionButton />
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={handlePrevMonth}
          >
            <ChevronLeftIcon />
          </Button>
          <span className="min-w-[132px] text-center text-sm font-semibold text-ink">
            {format(currentDate, "MMMM yyyy")}
          </span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next month"
            disabled={isThisMonth}
            onClick={handleNextMonth}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </PageHeader>

      {isPending ? (
        <div className="flex flex-col gap-5">
          <Skeleton className="h-[260px] rounded-[20px]" />
          <Skeleton className="h-[420px] rounded-2xl" />
        </div>
      ) : !monthData ? (
        <LoadError message="Your timesheet didn’t load." onRetry={() => refetch()} />
      ) : (
        <div>
          <DayHero
            date={currentDate}
            isToday={false}
            heading={format(currentDate, "MMMM yyyy")}
            summary={summary}
          />
          <DataTable
            columns={attendanceSummaryColumns}
            data={visible}
            mobileRow={AttendanceSummaryMobileRow}
            hideTableOnMobile
            toolbarLeft={<FilterPills value={status} onChange={setStatus} options={filters} label="Filter by status" />}
          />
        </div>
      )}
      <MyCorrections />
    </>
  );
}
