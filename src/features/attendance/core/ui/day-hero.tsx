import * as React from "react";
import { format } from "date-fns";

import { cn } from "@/lib/utils";
import { BrandRing } from "@/shared/ui/brand-ring";
import { PANEL_CLASS, PanelBar } from "@/shared/ui/panel-meter";

import type { summarizeDay } from "../lib/timesheet-stats";
import type { AttendanceMetrics } from "../types/attendance.type";
import { safeFormatTime } from "./attendance-columns";

/** Small label-over-number block for the deep-teal panel. */
export function HeroFigure({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="truncate text-[13px] font-medium text-panel-ink">{label}</span>
      <span className="font-display text-[24px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-cream">
        {value}
      </span>
      {hint ? <span className="text-[12.5px] text-panel-ink">{hint}</span> : null}
    </div>
  );
}

/** Null means there was nothing yesterday to compare with. */
function versusYesterday(change: number | null | undefined) {
  if (change === null || change === undefined) return undefined;
  if (change === 0) return "Same as yesterday";
  return `${Math.abs(change)}% ${change > 0 ? "more" : "fewer"} than yesterday`;
}

export function DayHero({
  date,
  isToday,
  summary,
  metrics,
  heading,
  className,
}: {
  date: Date;
  isToday: boolean;
  /** Replaces the date line, e.g. a month on the employee timesheet. */
  heading?: string;
  summary: ReturnType<typeof summarizeDay>;
  metrics?: AttendanceMetrics;
  className?: string;
}) {
  const { rate, clockedIn, late, absent, weekend, holiday, averageCheckIn } = summary;

  return (
    <section aria-label="Attendance for this day" className={cn(PANEL_CLASS, "@container gap-7", className)}>
      {/* Large beside the figures where there's room, else in the empty top corner. */}
      <BrandRing className="-right-28 -top-28 hidden size-56 @min-[480px]:block @min-[960px]:-bottom-[170px] @min-[960px]:-right-24 @min-[960px]:top-auto @min-[960px]:size-80" />

      <div className="relative flex flex-col gap-2">
        <span className="text-sm font-medium text-panel-ink">
          {heading ??
            (isToday ? `Today, ${format(date, "EEEE d MMMM")}` : format(date, "EEEE d MMMM yyyy"))}
        </span>
        {rate === null ? (
          <span className="font-display text-[32px] font-semibold leading-none tracking-[-0.03em] text-cream sm:text-[38px]">
            {weekend > 0 ? "Weekend" : holiday > 0 ? "Public holiday" : "No records"}
          </span>
        ) : (
          <span className="flex items-baseline gap-3">
            <span className="font-display text-[44px] font-semibold leading-none tracking-[-0.03em] text-cream sm:text-[56px]">
              {rate}%
            </span>
            <span className="text-[15px] text-panel-ink">attendance</span>
          </span>
        )}
      </div>

      <div className="relative flex max-w-[720px] flex-col gap-5">
        {rate === null ? null : <PanelBar label="Attendance" percent={rate} />}
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          <HeroFigure
            label="Clocked in"
            value={clockedIn}
            hint={versusYesterday(metrics?.attendanceChangePercent)}
          />
          <HeroFigure
            label="Late"
            value={late}
            hint={versusYesterday(metrics?.lateChangePercent)}
          />
          <HeroFigure label="Absent" value={absent} />
          <HeroFigure
            label="Average check-in"
            value={averageCheckIn ? safeFormatTime(averageCheckIn, "h:mm a") : "–"}
          />
        </div>
      </div>
    </section>
  );
}
