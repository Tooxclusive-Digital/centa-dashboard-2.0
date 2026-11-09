"use client";

import { format } from "date-fns";

import { cn } from "@/lib/utils";
import { useReportExport } from "@/shared/hooks/use-report-export";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  ArrowDownIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  XCircleIcon,
} from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { ReportYearMonthSelector } from "@/shared/ui/report-year-month-selector";
import { StatTile } from "@/shared/ui/stat-tile";

import { useAttendanceReport } from "../hooks/use-attendance-report";
import { DashboardAttendanceSummary } from "./DashboardAttendanceSummary";
import { MonthlySummaryColumns } from "./MonthlySummaryColumns";

function ReportSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12">
        <Skeleton className="h-[260px] rounded-[20px] xl:col-span-8" />
        <Skeleton className="h-[260px] rounded-[20px] xl:col-span-4" />
      </div>
      <Skeleton className="h-[320px] rounded-[20px]" />
      <Skeleton className="h-[420px] rounded-2xl" />
    </div>
  );
}

export function AttendanceReportContainer() {
  const {
    year,
    month,
    setYear,
    setMonth,
    yearMonth,
    data,
    isPending,
    isPlaceholderData,
    refetch,
    token,
    years,
    months,
  } = useAttendanceReport();

  const { exportAttendanceReport, isExporting } = useReportExport(token);

  const monthLabel = format(new Date(Number(year), Number(month) - 1, 1), "MMMM yyyy");
  const monthly = data?.monthlySummary ?? [];
  const total = (key: "present" | "late" | "absent" | "onLeave") =>
    monthly.reduce((sum, row) => sum + row[key], 0);

  return (
    <>
      <PageHeader
        title="Attendance summary"
        description="How attendance is tracking across the company."
      >
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" isLoading={isExporting}>
              <ArrowDownIcon />
              Export
              <ChevronDownIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={4} className="min-w-[200px]">
            <DropdownMenuItem
              onSelect={() =>
                exportAttendanceReport("gen-daily-attendance-summary", yearMonth)
              }
            >
              Today’s attendance
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                exportAttendanceReport("gen-monthly-attendance-summary", yearMonth)
              }
            >
              {monthLabel} summary
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </PageHeader>

      {isPending ? (
        <ReportSkeleton />
      ) : !data ? (
        <LoadError message="This report didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          <DashboardAttendanceSummary dashboard={data.dailySummary?.dashboard} />

          <section aria-labelledby="monthly-summary-title" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="monthly-summary-title"
                className="font-display text-xl font-semibold tracking-[-0.01em] text-ink"
              >
                {monthLabel}
              </h2>
              <ReportYearMonthSelector
                year={year}
                month={month}
                years={years}
                months={months}
                onYearChange={setYear}
                onMonthChange={setMonth}
                monthWidth="w-[140px]"
              />
            </div>

            <div
              className={cn(
                "flex flex-col transition-opacity",
                isPlaceholderData && "opacity-60",
              )}
            >
              <div className="grid grid-cols-2 gap-4 sm:gap-5 xl:grid-cols-4">
                <StatTile icon={<CheckCircleIcon />} label="Days present" value={total("present")} />
                <StatTile icon={<ClockIcon />} label="Days late" value={total("late")} />
                <StatTile icon={<XCircleIcon />} label="Days absent" value={total("absent")} />
                <StatTile icon={<CalendarIcon />} label="Days on leave" value={total("onLeave")} />
              </div>

              <DataTable
                columns={MonthlySummaryColumns}
                data={monthly}
                filterKey="name"
                filterPlaceholder="Search by employee"
              />
            </div>
          </section>
        </>
      )}
    </>
  );
}
