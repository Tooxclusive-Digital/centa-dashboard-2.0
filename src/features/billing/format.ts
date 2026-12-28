import type { BillingCycle } from "./types";

export const naira = (amount: number) =>
  `${amount < 0 ? "−" : ""}₦${Math.abs(Math.round(amount)).toLocaleString("en-NG")}`;

/**
 * Billing days are Lagos days, as in the emails, the receipts and the
 * morning card run, wherever the person reading this is.
 */
const inLagos = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", ...options });

const DAY_MONTH = inLagos({ day: "numeric", month: "long" });
const DAY_MONTH_YEAR = inLagos({ day: "numeric", month: "long", year: "numeric" });
const TABLE_DATE = inLagos({ day: "numeric", month: "short", year: "numeric" });
const WEEKDAY = inLagos({ weekday: "long" });

const DAY_MS = 86_400_000;

type When = string | Date;

/** "14 January", with the year once it could be mistaken for another one. */
export function day(value: When) {
  const date = new Date(value);
  const faraway = Math.abs(date.getTime() - Date.now()) > 300 * DAY_MS;
  return (faraway ? DAY_MONTH_YEAR : DAY_MONTH).format(date);
}

/** "Thursday, 14 January" */
export const weekday = (value: When) => `${WEEKDAY.format(new Date(value))}, ${day(value)}`;

/** "14 Jan 2027" */
export const tableDate = (value: When) => TABLE_DATE.format(new Date(value));

export const daysBetween = (from: When, to: When) =>
  Math.ceil((new Date(to).getTime() - new Date(from).getTime()) / DAY_MS);

/** How much of a stretch of time has gone, 0 to 100. */
export function percentGone(from: When, to: When) {
  const start = new Date(from).getTime();
  const gone = (Date.now() - start) / (new Date(to).getTime() - start);
  return Math.round(Math.min(1, Math.max(0, gone)) * 100);
}

export const count = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString("en-NG")} ${n === 1 ? one : many}`;

export const people = (n: number) => count(n, "person", "people");

/** "in 18 days", "tomorrow", "3 days ago" */
export function fromNow(days: number) {
  if (days > 1) return `in ${days} days`;
  if (days === 1) return "tomorrow";
  if (days === 0) return "today";
  return `${count(-days, "day")} ago`;
}

export function listWords(words: string[]) {
  return words.length < 2
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/** The labels are the API's too (backend subscription-rules.ts). */
export const CYCLES: Record<BillingCycle, { label: string; per: string; adverb: string; months: number }> = {
  monthly: { label: "Monthly", per: "a month", adverb: "monthly", months: 1 },
  quarterly: { label: "Quarterly", per: "every three months", adverb: "quarterly", months: 3 },
  semiannual: { label: "Every six months", per: "every six months", adverb: "every six months", months: 6 },
  annual: { label: "Yearly", per: "a year", adverb: "yearly", months: 12 },
};

export const isCycle = (value: string | null): value is BillingCycle =>
  value !== null && value in CYCLES;
