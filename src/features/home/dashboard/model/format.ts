import { format, isSameMonth, isValid, parseISO } from "date-fns";

/** ₦18.4m / ₦920k / ₦850 — for chart axes and headline figures. */
export function formatNairaCompact(value: number) {
  const abs = Math.abs(value);
  const oneDp = (n: number) => n.toFixed(1).replace(/\.0$/, "");
  if (abs >= 1_000_000_000) return `₦${oneDp(value / 1_000_000_000)}bn`;
  if (abs >= 1_000_000) return `₦${oneDp(value / 1_000_000)}m`;
  if (abs >= 1_000) return `₦${Math.round(value / 1_000)}k`;
  return `₦${Math.round(value)}`;
}

/** Accepts Date, ISO string, or "yyyy-MM-dd"; returns null if unparseable. */
export function toDate(value: Date | string | null | undefined) {
  if (!value) return null;
  const d = value instanceof Date ? value : parseISO(value);
  return isValid(d) ? d : null;
}

/** "16–20 Nov", "28 Nov – 2 Dec", "16 Nov" */
export function formatDayRange(start: Date, end: Date) {
  if (format(start, "yyyy-MM-dd") === format(end, "yyyy-MM-dd")) {
    return format(start, "d MMM");
  }
  if (isSameMonth(start, end)) {
    return `${format(start, "d")}–${format(end, "d MMM")}`;
  }
  return `${format(start, "d MMM")} – ${format(end, "d MMM")}`;
}

/** "2026-10" → "Oct"; "October" → "Oct". */
export function shortMonth(month: string) {
  if (/^\d{4}-\d{2}/.test(month)) {
    const d = parseISO(`${month.slice(0, 7)}-01`);
    return isValid(d) ? format(d, "MMM") : month;
  }
  return month.slice(0, 3);
}

/** "2026-10" → "October 2026"; other labels pass through. */
export function longMonth(month: string) {
  if (/^\d{4}-\d{2}/.test(month)) {
    const d = parseISO(`${month.slice(0, 7)}-01`);
    return isValid(d) ? format(d, "MMMM yyyy") : month;
  }
  return month;
}

export function timeOfDay(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

/** "on_leave" → "On leave" */
export function humanize(value: string) {
  const s = value.replace(/[_-]+/g, " ").trim().toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
