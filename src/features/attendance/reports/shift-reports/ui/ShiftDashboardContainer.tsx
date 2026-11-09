"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { useOfficeLocationsQuery } from "@/features/attendance/settings/shifts/hooks/use-office-locations-query";
import { cn } from "@/lib/utils";
import { useReportExport } from "@/shared/hooks/use-report-export";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { ReportExportButton } from "@/shared/ui/report-export-button";
import { ReportYearMonthSelector } from "@/shared/ui/report-year-month-selector";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import type { Department } from "@/types/employees.type";

import { useShiftDashboardMonth } from "../hooks/use-shift-dashboard-month";
import { ShiftBreakdownTable } from "./ShiftBreakdownTable";
import { ShiftSummaryCards } from "./ShiftSummaryCards";

const ALL = "all";

function FilterSelect({
  label,
  allLabel,
  value,
  options,
  onChange,
}: {
  label: string;
  allLabel: string;
  value: string;
  options: { id: string; name: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Select
      value={value || ALL}
      onValueChange={(next) => onChange(next === ALL ? "" : next)}
    >
      <SelectTrigger aria-label={label} className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function ShiftDashboardContainer() {
  const {
    token,
    years,
    months,
    year,
    month,
    setYear,
    setMonth,
    locationId,
    departmentId,
    setLocationId,
    setDepartmentId,
    queryString,
    data,
    isPending,
    isPlaceholderData,
    refetch,
  } = useShiftDashboardMonth();

  const { exportByUrl, isExporting } = useReportExport(token);

  const { data: session } = useSession();
  const axiosInstance = useAxiosAuth();
  const { data: locations = [] } = useOfficeLocationsQuery();
  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["departments"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axiosInstance.get("/api/department");
      return res.data.data;
    },
  });

  return (
    <>
      <PageHeader
        title="Shift reports"
        description="Who was rostered each month, and who turned up."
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
          onExport={() => exportByUrl(`/api/attendance-report/gen-shift-summary?${queryString}`)}
          endpointLabel="Shift report"
        />
      </PageHeader>

      {isPending ? (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-4 sm:gap-5 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[112px] rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-[420px] rounded-2xl" />
        </div>
      ) : !data ? (
        <LoadError message="This report didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className={cn("transition-opacity", isPlaceholderData && "opacity-60")}>
          <ShiftSummaryCards summary={data.monthlySummary} breakdown={data.detailedBreakdown} />
          <ShiftBreakdownTable
            data={data.detailedBreakdown}
            toolbarLeft={
              <div className="flex flex-wrap gap-2">
                <FilterSelect
                  label="Location"
                  allLabel="All locations"
                  value={locationId}
                  options={locations}
                  onChange={setLocationId}
                />
                <FilterSelect
                  label="Department"
                  allLabel="All departments"
                  value={departmentId}
                  options={departments}
                  onChange={setDepartmentId}
                />
              </div>
            }
          />
        </div>
      )}
    </>
  );
}
