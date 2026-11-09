"use client";

import Link from "next/link";
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  isWeekend,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import type { Holiday, Leave } from "@/features/leave/types/leave.type";
import { ChartKey } from "@/features/reports/ui/report-charts";
import { cn } from "@/lib/utils";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/shared/ui/tooltip";

export type CalendarView = "month" | "timeline";

const LEAVE_COLOR = "#1C8792";
const HOLIDAY_COLOR = "#B8790A";
const KEY = [
  { label: "On leave", color: LEAVE_COLOR },
  { label: "Public holiday", color: HOLIDAY_COLOR },
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_CHIPS = 3;

const keyOf = (date: Date) => format(date, "yyyy-MM-dd");
const dayOf = (value: string) => value.slice(0, 10);
const covers = (leave: Leave, key: string) =>
  dayOf(leave.startDate) <= key && dayOf(leave.endDate) >= key;

function rangeLabel(leave: Leave) {
  const start = format(parseISO(dayOf(leave.startDate)), "d MMM");
  const end = format(parseISO(dayOf(leave.endDate)), "d MMM");
  return start === end ? start : `${start} – ${end}`;
}

function LeaveChip({ leave }: { leave: Leave }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className="block truncate rounded-md bg-primary-soft px-1.5 py-0.5 text-[12px] font-medium capitalize text-primary"
        >
          {leave.employeeName}
        </span>
      </TooltipTrigger>
      <TooltipContent>
        <span className="capitalize">{leave.leaveType}</span>, {rangeLabel(leave)}
      </TooltipContent>
    </Tooltip>
  );
}

function HolidayChip({ holiday }: { holiday: Holiday }) {
  return (
    <span
      title={holiday.name}
      className="block truncate rounded-md bg-warning-soft px-1.5 py-0.5 text-[12px] font-medium text-warning-ink"
    >
      {holiday.name}
    </span>
  );
}

function MoreOnDay({ date, leaves }: { date: Date; leaves: Leave[] }) {
  return (
    <Popover>
      <PopoverTrigger className="rounded-md px-1.5 text-left text-[12px] font-medium text-ink-2 hover:text-ink">
        +{leaves.length} more
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64">
        <p className="text-sm font-semibold text-ink">{format(date, "EEEE d MMMM")}</p>
        <ul className="mt-2 flex flex-col gap-2 text-sm">
          {leaves.map((leave) => (
            <li key={leave.requestId}>
              <div className="font-medium capitalize text-ink">{leave.employeeName}</div>
              <div className="text-[13px] capitalize text-ink-3">
                {leave.leaveType}, {rangeLabel(leave)}
              </div>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function MonthGrid({
  month,
  leaves,
  holidays,
}: {
  month: Date;
  leaves: Leave[];
  holidays: Holiday[];
}) {
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month)),
    end: endOfWeek(endOfMonth(month)),
  });

  return (
    <TooltipProvider>
      <div className="overflow-hidden rounded-xl border-l border-t border-[#EEF1F3]">
        <div className="grid grid-cols-7">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="border-b border-r border-[#EEF1F3] bg-[#FAFBFC] py-2 text-center text-[13px] font-medium text-ink-3"
            >
              {day}
            </div>
          ))}
          {days.map((date) => {
            const key = keyOf(date);
            const inMonth = isSameMonth(date, month);
            const dayLeaves = isWeekend(date) ? [] : leaves.filter((leave) => covers(leave, key));
            const holiday = holidays.find((item) => dayOf(item.date) === key);
            const room = MAX_CHIPS - (holiday ? 1 : 0);
            const shown = dayLeaves.length > room ? dayLeaves.slice(0, room - 1) : dayLeaves;
            const hidden = dayLeaves.slice(shown.length);

            return (
              <div
                key={key}
                className={cn(
                  "flex min-h-[124px] min-w-0 flex-col gap-1 border-b border-r border-[#EEF1F3] p-1.5",
                  isWeekend(date) || !inMonth ? "bg-[#FAFBFC]" : "bg-white",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-[13px] font-medium tabular-nums",
                    isToday(date) ? "bg-primary text-white" : inMonth ? "text-ink-2" : "text-ink-4",
                  )}
                >
                  {format(date, "d")}
                </span>
                {holiday ? <HolidayChip holiday={holiday} /> : null}
                {shown.map((leave) => (
                  <LeaveChip key={leave.requestId} leave={leave} />
                ))}
                {hidden.length ? <MoreOnDay date={date} leaves={hidden} /> : null}
              </div>
            );
          })}
        </div>
      </div>
    </TooltipProvider>
  );
}

/** On phones a seven-column grid can't hold names, so the month reads as a list. */
function Agenda({
  leaves,
  holidays,
}: {
  leaves: Leave[];
  holidays: Holiday[];
}) {
  const entries = [
    ...leaves.map((leave) => ({
      id: leave.requestId,
      sort: dayOf(leave.startDate),
      when: rangeLabel(leave),
      title: leave.employeeName,
      detail: leave.leaveType,
      color: LEAVE_COLOR,
    })),
    ...holidays.map((holiday) => ({
      id: `holiday-${holiday.date}-${holiday.name}`,
      sort: dayOf(holiday.date),
      when: format(parseISO(dayOf(holiday.date)), "d MMM"),
      title: holiday.name,
      detail: "Public holiday",
      color: HOLIDAY_COLOR,
    })),
  ].sort((a, b) => a.sort.localeCompare(b.sort));

  if (!entries.length) return <EmptyNote>No approved leave or holidays this month.</EmptyNote>;

  return (
    <ul className="flex flex-col">
      {entries.map((entry) => (
        <li key={entry.id} className="flex gap-3 border-t border-[#EEF1F3] py-3 first:border-t-0 first:pt-0">
          <span
            aria-hidden="true"
            className="mt-1.5 size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium capitalize text-ink">{entry.title}</div>
            <div className="truncate text-[13px] capitalize text-ink-3">{entry.detail}</div>
          </div>
          <span className="shrink-0 text-[13px] tabular-nums text-ink-2">{entry.when}</span>
        </li>
      ))}
    </ul>
  );
}

function Timeline({
  month,
  leaves,
  holidays,
}: {
  month: Date;
  leaves: Leave[];
  holidays: Holiday[];
}) {
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const holidayKeys = new Set(holidays.map((holiday) => dayOf(holiday.date)));

  const people = new Map<string, Leave[]>();
  for (const leave of leaves) {
    people.set(leave.employeeName, [...(people.get(leave.employeeName) ?? []), leave]);
  }

  if (!people.size) return <EmptyNote>No approved leave this month.</EmptyNote>;

  const columnTint = (date: Date) =>
    holidayKeys.has(keyOf(date))
      ? "bg-warning-soft"
      : isWeekend(date)
        ? "bg-[#FAFBFC]"
        : undefined;

  return (
    <TooltipProvider>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 min-w-[180px] bg-white py-2 pr-3 text-left text-[13px] font-medium text-ink-3">
                Employee
              </th>
              {days.map((date) => (
                <th
                  key={keyOf(date)}
                  className={cn(
                    "min-w-8 py-2 text-center text-[12px] font-medium tabular-nums",
                    isToday(date) ? "text-primary" : "text-ink-3",
                    columnTint(date),
                  )}
                >
                  <div>{format(date, "EEEEE")}</div>
                  <div>{format(date, "d")}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from(people, ([name, personLeaves]) => {
              const employeeId = personLeaves[0].employeeId;
              const onDay = days.map((date) =>
                isWeekend(date)
                  ? undefined
                  : personLeaves.find((leave) => covers(leave, keyOf(date))),
              );
              return (
                <tr key={name} className="border-t border-[#EEF1F3]">
                  <td className="sticky left-0 z-10 max-w-[220px] truncate bg-white py-2 pr-3 font-medium capitalize text-ink">
                    {employeeId ? (
                      <Link href={`/dashboard/employees/${employeeId}`} className="no-underline hover:text-primary">
                        {name}
                      </Link>
                    ) : (
                      name
                    )}
                  </td>
                  {days.map((date, index) => {
                    const leave = onDay[index];
                    return (
                      <td key={keyOf(date)} className={cn("h-10 p-0", columnTint(date))}>
                        {leave ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div
                                tabIndex={0}
                                aria-label={`${name}, ${leave.leaveType}, ${rangeLabel(leave)}`}
                                className={cn(
                                  "h-5 bg-[#1C8792]",
                                  !onDay[index - 1] && "ml-1 rounded-l-full",
                                  !onDay[index + 1] && "mr-1 rounded-r-full",
                                )}
                              />
                            </TooltipTrigger>
                            <TooltipContent>
                              <span className="capitalize">{leave.leaveType}</span>, {rangeLabel(leave)}
                            </TooltipContent>
                          </Tooltip>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </TooltipProvider>
  );
}

export default function LeaveCalendar({
  month,
  view,
  leaves,
  holidays,
}: {
  month: Date;
  view: CalendarView;
  leaves: Leave[];
  holidays: Holiday[];
}) {
  const first = keyOf(startOfMonth(month));
  const last = keyOf(endOfMonth(month));
  const approved = leaves.filter(
    (leave) =>
      leave.status === "approved" && dayOf(leave.startDate) <= last && dayOf(leave.endDate) >= first,
  );
  const monthHolidays = holidays.filter(
    (holiday) => dayOf(holiday.date) >= first && dayOf(holiday.date) <= last,
  );

  return (
    <DashboardCard title={format(month, "MMMM yyyy")} action={<ChartKey series={KEY} />}>
      {view === "month" ? (
        <>
          <div className="hidden sm:block">
            <MonthGrid month={month} leaves={approved} holidays={monthHolidays} />
          </div>
          <div className="sm:hidden">
            <Agenda leaves={approved} holidays={monthHolidays} />
          </div>
        </>
      ) : (
        <Timeline month={month} leaves={approved} holidays={monthHolidays} />
      )}
    </DashboardCard>
  );
}
