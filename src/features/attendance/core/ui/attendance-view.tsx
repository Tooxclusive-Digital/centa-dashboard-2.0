"use client";

import { useState } from "react";
import { format } from "date-fns";
import { useSession } from "next-auth/react";

import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

import { useAttendanceSummaryQuery } from "../hooks/use-attendance-summary-query";
import { useDailyAttendanceQuery } from "../hooks/use-daily-attendance-query";
import { useTimesheetDate } from "../hooks/use-timesheet-date";
import { Timesheet } from "./timesheet";

function TimesheetSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12">
        <Skeleton className="h-[260px] rounded-[20px] xl:col-span-8" />
        <Skeleton className="h-[260px] rounded-[20px] xl:col-span-4" />
      </div>
      <Skeleton className="h-[420px] rounded-2xl" />
    </div>
  );
}

export function AttendanceView() {
  const { data: session } = useSession();
  const { date, isToday, setDate, goToPreviousDay, goToNextDay, goToToday } =
    useTimesheetDate();
  const [pickerOpen, setPickerOpen] = useState(false);

  // Only today's endpoint has comparisons; past days come from a list-only one.
  const today = useDailyAttendanceQuery();
  const pastDay = useAttendanceSummaryQuery(
    isToday ? undefined : date,
    Boolean(session?.backendTokens?.accessToken),
  );

  const active = isToday ? today : pastDay;
  const rows = isToday ? today.data?.summaryList : pastDay.data;

  return (
    <>
      <PageHeader
        title="Timesheet"
        description="Clock-ins, lateness and absences across your team."
      >
        {isToday ? null : (
          <Button variant="ghost" onClick={goToToday}>
            Today
          </Button>
        )}
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous day"
            onClick={goToPreviousDay}
          >
            <ChevronLeftIcon />
          </Button>
          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="min-w-[172px] justify-start">
                <CalendarIcon />
                {isToday ? `Today, ${format(date, "d MMM")}` : format(date, "EEE d MMM yyyy")}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-auto p-0">
              <Calendar
                mode="single"
                selected={date}
                defaultMonth={date}
                onSelect={(picked) => {
                  if (picked) setDate(picked);
                  setPickerOpen(false);
                }}
                disabled={(d) => d > new Date()}
              />
            </PopoverContent>
          </Popover>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next day"
            disabled={isToday}
            onClick={goToNextDay}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </PageHeader>

      {active.isPending ? (
        <TimesheetSkeleton />
      ) : !rows ? (
        <LoadError message="This timesheet didn’t load." onRetry={() => active.refetch()} />
      ) : (
        <Timesheet
          date={date}
          isToday={isToday}
          rows={rows}
          metrics={isToday ? today.data?.metrics : undefined}
        />
      )}
    </>
  );
}
