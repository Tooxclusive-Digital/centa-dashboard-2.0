import * as React from "react";
import { format, isValid, parseISO } from "date-fns";

/** Label on the left, value on the right; goes inside a <dl>. */
export function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line-faint py-3 text-sm first:border-t-0 first:pt-0 last:pb-0">
      <dt className="shrink-0 text-ink-3">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium text-ink">{children}</dd>
    </div>
  );
}

export function formatDay(value: string | null | undefined) {
  if (!value) return "–";
  const d = parseISO(value);
  return isValid(d) ? format(d, "d MMM yyyy") : "–";
}
