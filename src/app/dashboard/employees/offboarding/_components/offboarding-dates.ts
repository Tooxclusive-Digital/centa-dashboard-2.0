import { differenceInCalendarDays, format, isValid, parseISO } from "date-fns";

import type { OffboardingStatus } from "@/types/offboarding/offboarding.type";

/** "12 Dec 2026", or a dash. */
export function formatDate(value: string | null | undefined) {
  if (!value) return "–";
  const d = parseISO(value.slice(0, 10));
  return isValid(d) ? format(d, "d MMM yyyy") : "–";
}

/** Days from today to a yyyy-mm-dd date: negative once it has passed. */
export function daysUntil(value: string) {
  return differenceInCalendarDays(parseISO(value.slice(0, 10)), new Date());
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * Where someone is relative to their last day: "Last day in 5 days",
 * "Left 3 days ago". They leave the day after their last day.
 */
export function lastDayNote(terminationDate: string, left: boolean) {
  const days = daysUntil(terminationDate);
  if (days > 0) return `Last day in ${plural(days, "day")}`;
  if (days === 0) return "Last day today";
  const since = -days;
  if (!left) return `Last day was ${plural(since, "day")} ago`;
  return since === 1 ? "Left today" : `Left ${plural(since - 1, "day")} ago`;
}

/** What an offboarding's status means to HR. */
export function offboardingStage(status: OffboardingStatus, left: boolean) {
  if (status === "pending") return { label: "Not confirmed", badge: "draft" as const };
  if (status === "completed") return { label: left ? "Done" : "Tasks done", badge: "completed" as const };
  return { label: "In progress", badge: "in_progress" as const };
}

/** When a task is due, as set on its checklist template. */
export const DUE_OPTIONS: { value: number | null; label: string }[] = [
  { value: -14, label: "2 weeks before the last day" },
  { value: -7, label: "1 week before the last day" },
  { value: -3, label: "3 days before the last day" },
  { value: -1, label: "The day before the last day" },
  { value: null, label: "By the last day" },
  { value: 1, label: "The day after the last day" },
  { value: 7, label: "1 week after the last day" },
];

export function dueLabel(offset: number | null | undefined) {
  const preset = DUE_OPTIONS.find((o) => o.value === (offset ?? null));
  if (preset) return preset.label;
  const n = offset ?? 0;
  return n < 0
    ? `${plural(-n, "day")} before the last day`
    : `${plural(n, "day")} after the last day`;
}
