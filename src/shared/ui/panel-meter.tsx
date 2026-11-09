import { differenceInCalendarDays, format, isValid, parseISO } from "date-fns";

import { cn } from "@/lib/utils";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";

/** Deep-teal hero panel shared by the redesigned overview and detail pages. */
export const PANEL_CLASS =
  "relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[20px] bg-panel px-7 py-[26px] max-sm:p-5";

export const PANEL_LINK_CLASS = cn(
  "relative inline-flex min-h-8 items-center gap-1.5 self-start border-b border-cream/35 text-sm font-semibold text-cream no-underline hover:border-cream hover:text-cream",
  focusRingOnPanel,
);

/** Where today falls in a date range. Null when either date is unusable. */
export function periodTiming(
  startDate: string | null | undefined,
  endDate: string | null | undefined,
) {
  if (!startDate || !endDate) return null;
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  if (!isValid(start) || !isValid(end)) return null;

  const today = new Date();
  const totalDays = Math.max(differenceInCalendarDays(end, start) + 1, 1);
  const untilStart = differenceInCalendarDays(start, today);
  const elapsed = Math.min(Math.max(1 - untilStart, 0), totalDays);

  return {
    start,
    end,
    untilStart,
    daysLeft: differenceInCalendarDays(end, today),
    percent: Math.round((elapsed / totalDays) * 100),
  };
}

export function formatPeriod(start: Date, end: Date) {
  return start.getFullYear() === end.getFullYear()
    ? `${format(start, "d MMM")} – ${format(end, "d MMM yyyy")}`
    : `${format(start, "d MMM yyyy")} – ${format(end, "d MMM yyyy")}`;
}

export const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function periodCountdown(untilStart: number, daysLeft: number) {
  if (untilStart > 0) return `Starts in ${days(untilStart)}`;
  if (daysLeft < 0) return "Ended";
  if (daysLeft === 0) return "Ends today";
  return `${days(daysLeft)} left`;
}

/** The one thick coral bar under a hero number on the deep-teal panel. */
export function PanelBar({ label, percent }: { label: string; percent: number }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-2.5 overflow-hidden rounded-full bg-white/12"
    >
      <div className="h-2.5 rounded-full bg-coral" style={{ width: `${percent}%` }} />
    </div>
  );
}

/** Labelled progress bar for use on the deep-teal panel. */
export function PanelMeter({
  label,
  value,
  percent,
  barClassName,
}: {
  label: string;
  value: string;
  percent: number;
  barClassName: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="truncate text-[13px] font-medium text-panel-ink">{label}</span>
        <span className="shrink-0 text-sm font-semibold tabular-nums text-cream">{value}</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 overflow-hidden rounded-full bg-white/12"
      >
        <div
          className={cn("h-2 rounded-full", barClassName)}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
