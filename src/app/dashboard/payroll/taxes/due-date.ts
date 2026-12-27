import { addDays, addMonths, format, isValid, isWeekend, parseISO } from "date-fns";

import type { Taxes } from "@/types/taxes.type";

/** `days` working days after a date, without weekends. */
function workingDaysAfter(date: Date, days: number) {
  let next = date;
  for (let left = days; left > 0; ) {
    next = addDays(next, 1);
    if (!isWeekend(next)) left--;
  }
  return next;
}

/**
 * When a remittance is due. PAYE for a month is due by the 10th of the next
 * one, pension within 7 working days of paying staff, and NHF within a month
 * of deducting it. Null for the rest, such as a cooperative: the company
 * agrees those itself.
 */
export function remittanceDueDate({
  tax_type,
  month,
  paid_on,
}: Pick<Taxes, "tax_type" | "month" | "paid_on">): Date | null {
  if (tax_type === "PAYE") {
    const first = parseISO(`${month.slice(0, 7)}-01`);
    return isValid(first) ? addDays(addMonths(first, 1), 9) : null;
  }
  const paid = paid_on ? parseISO(paid_on.slice(0, 10)) : null;
  if (!paid || !isValid(paid)) return null;
  if (tax_type === "Pension") return workingDaysAfter(paid, 7);
  if (tax_type === "NHF") return addMonths(paid, 1);
  return null;
}

/** "10 Dec 2026", or a dash when there's no set date. */
export function remittanceDue(tax: Pick<Taxes, "tax_type" | "month" | "paid_on">) {
  const due = remittanceDueDate(tax);
  return due ? format(due, "d MMM yyyy") : "–";
}

/** "November 2026". */
export function payMonth(month: string) {
  const first = parseISO(`${month.slice(0, 7)}-01`);
  return isValid(first) ? format(first, "MMMM yyyy") : month;
}
