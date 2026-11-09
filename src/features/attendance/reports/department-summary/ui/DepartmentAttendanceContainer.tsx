"use client";

import { useMemo } from "react";

import { cn } from "@/lib/utils";
import { useReportExport } from "@/shared/hooks/use-report-export";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { ArrowDownIcon, ArrowUpIcon, CheckCircleIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { ReportExportButton } from "@/shared/ui/report-export-button";
import { ReportYearMonthSelector } from "@/shared/ui/report-year-month-selector";
import { StatTile } from "@/shared/ui/stat-tile";

import { useAttendanceReport } from "../../attendance-summary/hooks/use-attendance-report";
import { DepartmentAttendanceBarChart, type DepartmentRow } from "./DepartmentAttendanceChart";

const percentOf = (part: number, whole: number) =>
  whole ? Math.round((part / whole) * 100) : 0;

const AttendanceReportPage = () => {
  const {
    year,
    month,
    years,
    months,
    setYear,
    setMonth,
    yearMonth,
    data,
    isPending,
    isPlaceholderData,
    refetch,
    token,
  } = useAttendanceReport();

  const { exportAttendanceReport, isExporting } = useReportExport(token);

  const rows: DepartmentRow[] = useMemo(
    () =>
      Object.entries(data?.departmentSummary ?? {})
        .map(([department, { present, absent }]) => ({
          department,
          present,
          absent,
          rate: percentOf(present, present + absent),
        }))
        .sort((a, b) => a.rate - b.rate),
    [data],
  );

  const present = rows.reduce((sum, row) => sum + row.present, 0);
  const absent = rows.reduce((sum, row) => sum + row.absent, 0);
  const lowest = rows[0];
  const highest = rows[rows.length - 1];

  return (
    <>
      <PageHeader
        title="Department summary"
        description="Compare attendance across departments."
      >
        <ReportYearMonthSelector
          year={year}
          month={month}
          years={years}
          months={months}
          onYearChange={setYear}
          onMonthChange={setMonth}
          monthWidth="w-[140px]"
        />
        <ReportExportButton
          isLoading={isExporting}
          onExport={() => exportAttendanceReport("gen-department-report", yearMonth)}
          endpointLabel="Department summary"
        />
      </PageHeader>

      {isPending ? (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
            <Skeleton className="h-[112px] rounded-2xl" />
            <Skeleton className="h-[112px] rounded-2xl" />
            <Skeleton className="h-[112px] rounded-2xl" />
          </div>
          <Skeleton className="h-[360px] rounded-[20px]" />
        </div>
      ) : !data ? (
        <LoadError message="This report didn’t load." onRetry={() => refetch()} />
      ) : (
        <div
          className={cn(
            "flex flex-col gap-4 transition-opacity sm:gap-5",
            isPlaceholderData && "opacity-60",
          )}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
            <StatTile
              icon={<CheckCircleIcon />}
              label="Company attendance"
              value={`${percentOf(present, present + absent)}%`}
              footer={`${present} days present`}
            />
            <StatTile
              icon={<ArrowUpIcon />}
              label="Highest"
              value={highest ? `${highest.rate}%` : "–"}
              footer={highest?.department}
            />
            <StatTile
              icon={<ArrowDownIcon />}
              label="Lowest"
              value={lowest ? `${lowest.rate}%` : "–"}
              footer={lowest?.department}
            />
          </div>
          <DepartmentAttendanceBarChart rows={rows} />
        </div>
      )}
    </>
  );
};

export default AttendanceReportPage;
