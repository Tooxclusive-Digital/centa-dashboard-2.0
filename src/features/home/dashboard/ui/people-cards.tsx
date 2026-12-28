import {
  addDays,
  differenceInCalendarDays,
  endOfWeek,
  format,
  isWithinInterval,
  startOfDay,
  startOfWeek,
} from "date-fns";

import { cn } from "@/lib/utils";
import { PersonAvatar } from "@/shared/ui/person-avatar";

import { formatDayRange, toDate } from "../model/format";
import type { BirthdayEntry, NotInToday, SummaryData } from "../model/types";
import { CardLink, DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";

/* ------------------------------------------------------------- On leave */

/** Approved leave from today to Sunday: who's away now, then who's going. */
export function OnLeaveCard({
  leaves,
  loading,
  className,
}: {
  leaves?: SummaryData["recentLeaves"];
  loading: boolean;
  className?: string;
}) {
  const today = startOfDay(new Date());
  const week = {
    start: startOfWeek(today, { weekStartsOn: 1 }),
    end: endOfWeek(today, { weekStartsOn: 1 }),
  };

  // The summary is cached, so drop leave that ended since it was made.
  const rows = (leaves ?? [])
    .map((l) => ({ ...l, start: toDate(l.startDate), end: toDate(l.endDate) }))
    .filter((l): l is typeof l & { start: Date; end: Date } => !!l.start && !!l.end)
    .filter((l) => startOfDay(l.end) >= today)
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const thisWeek = rows.filter(
    (l) => l.start <= week.end && l.end >= week.start,
  ).length;

  const when = (start: Date, end: Date) => {
    if (isWithinInterval(today, { start: startOfDay(start), end: startOfDay(end) })) {
      return differenceInCalendarDays(end, start) === 0 ? "Today" : "Away now";
    }
    const days = differenceInCalendarDays(start, today);
    if (days === 1) return "Tomorrow";
    if (days > 1 && days < 7) return format(start, "EEE");
    return format(start, "d MMM");
  };

  return (
    <DashboardCard
      title="On leave"
      action={
        thisWeek ? (
          <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
            {thisWeek} this week
          </span>
        ) : undefined
      }
      className={cn("gap-3.5", className)}
    >
      {loading ? (
        <ListSkeleton />
      ) : rows.length === 0 ? (
        <EmptyNote>No one is on leave this week.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {rows.slice(0, 4).map((l, i) => (
            <li key={`${l.name}-${i}`} className="flex items-center gap-3">
              <PersonAvatar name={l.name} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold text-ink">{l.name}</span>
                <span className="truncate text-[13px] text-ink-3">
                  {l.leaveType} · {formatDayRange(l.start, l.end)}
                </span>
              </span>
              <span className="shrink-0 text-xs font-medium text-ink-2">
                {when(l.start, l.end)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <CardLink href="/dashboard/leave/calendar">Open leave calendar</CardLink>
    </DashboardCard>
  );
}

/* -------------------------------------------------------- Not in today */

const NOT_IN_ROWS = 5;

/** Who isn't in today and why: absent, or not on today's rota. */
export function NotInTodayCard({
  data,
  loading,
  failed,
}: {
  data?: NotInToday;
  loading: boolean;
  failed: boolean;
}) {
  const rows = data?.rows ?? [];
  const absent = rows.filter((r) => r.reason === "absent").length;
  const noShift = rows.length - absent;
  const counts = [
    absent ? `${absent} absent` : null,
    noShift ? `${noShift} no shift` : null,
  ].filter(Boolean);

  return (
    <DashboardCard
      title="Not in today"
      action={
        counts.length ? (
          <span className="text-[13px] text-ink-3">{counts.join(" · ")}</span>
        ) : undefined
      }
      className="gap-3.5"
    >
      {loading ? (
        <ListSkeleton />
      ) : failed ? (
        <EmptyNote>This didn’t load. Refresh the page to try again.</EmptyNote>
      ) : rows.length === 0 ? (
        <EmptyNote>Everyone due in so far has clocked in.</EmptyNote>
      ) : (
        <>
          <ul className="flex flex-col gap-3.5">
            {rows.slice(0, NOT_IN_ROWS).map((r) => (
              <li key={r.employeeId} className="flex items-center gap-3">
                <PersonAvatar name={r.name} src={r.avatarUrl} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-semibold text-ink">{r.name}</span>
                  <span className="truncate text-[13px] text-ink-3">
                    {r.reason === "absent"
                      ? [r.dueAt ? `Due at ${r.dueAt}` : "Not clocked in", r.department]
                          .filter(Boolean)
                          .join(" · ")
                      : (r.department ?? "Not on today’s rota")}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
                    r.reason === "absent" ? "bg-coral-soft text-danger" : "bg-fill text-ink-2",
                  )}
                >
                  {r.reason === "absent" ? "Absent" : "No shift"}
                </span>
              </li>
            ))}
          </ul>
          {rows.length > NOT_IN_ROWS ? (
            <p className="text-[13px] text-ink-3">
              and {rows.length - NOT_IN_ROWS} more
            </p>
          ) : null}
        </>
      )}
      <CardLink href="/dashboard/attendance">Open attendance</CardLink>
    </DashboardCard>
  );
}

/* ------------------------------------------------------------- Birthdays */

export function UpcomingBirthdaysCard({
  birthdays,
  loading,
}: {
  birthdays?: BirthdayEntry[];
  loading: boolean;
}) {
  const rows = (birthdays ?? [])
    .slice()
    .sort((a, b) => a.daysAway - b.daysAway)
    .slice(0, 4);

  const chip = (b: BirthdayEntry) => {
    if (b.daysAway === 0) return { text: "Today", soon: true };
    if (b.daysAway === 1) return { text: "Tomorrow", soon: true };
    const d = toDate(b.nextOccurrence) ?? addDays(new Date(), b.daysAway);
    return { text: format(d, "EEE d MMM"), soon: false };
  };

  return (
    <DashboardCard title="Birthdays" className="gap-3.5">
      {loading ? (
        <ListSkeleton rows={2} />
      ) : rows.length === 0 ? (
        <EmptyNote>No birthdays in the next few weeks.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {rows.map((b) => {
            const name = `${b.firstName} ${b.lastName}`.trim();
            const c = chip(b);
            return (
              <li key={b.employeeId} className="flex items-center gap-3">
                <PersonAvatar name={name} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-semibold text-ink">{name}</span>
                  <span className="truncate text-[13px] text-ink-3">
                    {b.department ?? "—"}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
                    c.soon ? "bg-coral-soft text-danger" : "bg-fill text-ink-2",
                  )}
                >
                  {c.text}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardCard>
  );
}

/* ---------------------------------------------------------- Departments */

const MAX_DEPARTMENTS = 7;

export function DepartmentsCard({
  departments,
  loading,
}: {
  departments?: SummaryData["allDepartments"];
  loading: boolean;
}) {
  const sorted = (departments ?? [])
    .map((d) => ({ name: d.department, count: Number(d.employees) || 0 }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count);

  // Fold the long tail into "Other" rather than inventing more rows.
  const rows =
    sorted.length > MAX_DEPARTMENTS
      ? [
          ...sorted.slice(0, MAX_DEPARTMENTS - 1),
          {
            name: "Other",
            count: sorted.slice(MAX_DEPARTMENTS - 1).reduce((s, d) => s + d.count, 0),
          },
        ]
      : sorted;

  const total = sorted.reduce((s, d) => s + d.count, 0);
  const max = Math.max(1, ...rows.map((r) => r.count));

  return (
    <DashboardCard
      title="Employees by department"
      action={
        total ? (
          <span className="text-[13px] text-ink-3">
            {total} {total === 1 ? "person" : "people"}
          </span>
        ) : undefined
      }
      className="flex-[1_1_300px] gap-[18px] max-sm:basis-full"
    >
      {loading ? (
        <ListSkeleton rows={5} />
      ) : rows.length === 0 ? (
        <EmptyNote>No departments yet.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((d) => (
            <li
              key={d.name}
              className="grid grid-cols-[minmax(0,96px)_minmax(0,1fr)_28px] items-center gap-3"
            >
              <span className="truncate text-[13.5px] text-ink" title={d.name}>
                {d.name}
              </span>
              <span aria-hidden="true" className="h-2.5 overflow-hidden rounded-r bg-fill">
                <span
                  className="block h-2.5 rounded-r bg-brand-core"
                  style={{ width: `${(d.count / max) * 100}%` }}
                />
              </span>
              <span className="text-right text-[13.5px] font-semibold text-ink">{d.count}</span>
            </li>
          ))}
        </ul>
      )}
      <CardLink href="/dashboard/org/org-chart" className="mt-auto self-start">
        Open org chart
      </CardLink>
    </DashboardCard>
  );
}

function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-3.5">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-[38px] rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3 w-44" />
          </div>
        </div>
      ))}
    </div>
  );
}
