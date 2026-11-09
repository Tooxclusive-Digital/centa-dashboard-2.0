"use client";

import { useState } from "react";
import { addMonths, startOfMonth, subMonths } from "date-fns";

import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { FilterPills } from "@/shared/ui/filter-pills";
import { ChevronLeftIcon, ChevronRightIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { useLeaveManagement } from "../../leave-management/hooks/use-leave-management";
import LeaveCalendar, { type CalendarView } from "./LeaveCalendar";

export default function LeaveCalendarClient() {
  const leave = useLeaveManagement();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [view, setView] = useState<CalendarView>("month");

  return (
    <>
      <PageHeader title="Leave calendar" description="Approved leave and upcoming public holidays.">
        <FilterPills
          label="Calendar view"
          value={view}
          onChange={setView}
          options={[
            { value: "month", label: "Month" },
            { value: "timeline", label: "Timeline" },
          ]}
        />
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => setMonth((current) => subMonths(current, 1))}
          >
            <ChevronLeftIcon />
          </Button>
          <Button variant="outline" onClick={() => setMonth(startOfMonth(new Date()))}>
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={() => setMonth((current) => addMonths(current, 1))}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </PageHeader>

      {leave.isPending ? (
        <Skeleton className="h-[640px] rounded-2xl" />
      ) : !leave.data ? (
        <LoadError message="The calendar didn’t load." onRetry={() => leave.refetch()} />
      ) : (
        <LeaveCalendar
          month={month}
          view={view}
          leaves={leave.data.leaveRequests ?? []}
          holidays={leave.data.holidays ?? []}
        />
      )}
    </>
  );
}
