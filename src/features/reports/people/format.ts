import { format, parseISO } from "date-fns";

/** "2026-03" as "Mar" for an axis, "March 2026" for a tooltip. */
export const monthLabel = (key: string) => format(parseISO(`${key}-01`), "MMM");
export const monthTitle = (key: string) => format(parseISO(`${key}-01`), "MMMM yyyy");

export const dayLabel = (day: string) => format(parseISO(day), "d MMM yyyy");

export const count = (n: number) => n.toLocaleString("en-GB");
export const percent = (n: number) => `${n.toLocaleString("en-GB", { maximumFractionDigits: 1 })}%`;

/** 38 months as "3 yrs 2 mos"; under a year as "7 mos". */
export function duration(months: number) {
  const whole = Math.round(months);
  const years = Math.floor(whole / 12);
  const rest = whole % 12;
  const y = years ? `${years} ${years === 1 ? "yr" : "yrs"}` : "";
  const m = rest || !years ? `${rest} ${rest === 1 ? "mo" : "mos"}` : "";
  return [y, m].filter(Boolean).join(" ");
}

export const LEAVE_KIND_LABEL = {
  voluntary: "Voluntary",
  involuntary: "Involuntary",
  other: "Other",
} as const;

export const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  probation: "On probation",
  on_leave: "On leave",
};

/** Today and earlier dates as YYYY-MM-DD, in the browser's calendar. */
export function isoDay(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
