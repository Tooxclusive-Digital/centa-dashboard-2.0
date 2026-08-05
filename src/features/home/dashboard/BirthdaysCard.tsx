"use client";

import { format, parseISO } from "date-fns";
import { Avatars } from "../../../shared/ui/avatars";

export interface BirthdayEntry {
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string | null;
  /** MM-DD — the year is intentionally not exposed. */
  birthdayMonthDay: string;
  nextOccurrence: string;
  daysAway: number;
}

function whenLabel(daysAway: number, nextOccurrence: string) {
  if (daysAway === 0) return "Today";
  if (daysAway === 1) return "Tomorrow";
  if (daysAway < 7) return `In ${daysAway} days`;
  return format(parseISO(nextOccurrence), "MMM d");
}

export function BirthdaysCard({ data }: { data?: BirthdayEntry[] }) {
  const all = data ?? [];
  if (!all.length) return null;

  const today = all.filter((b) => b.daysAway === 0);
  const upcoming = all.filter((b) => b.daysAway > 0).slice(0, 4);

  return (
    <section className="rounded-xl border bg-white shadow-2xs overflow-hidden mb-10">
      {/* Header */}
      <div className="flex items-center gap-2 px-5 pt-4 pb-3">
        <span className="text-base" aria-hidden>
          🎂
        </span>
        <h3 className="text-md font-semibold">Birthdays</h3>
        {today.length > 0 && (
          <span className="ml-auto rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand">
            {today.length} today
          </span>
        )}
      </div>

      {/* Today — highlighted */}
      {today.length > 0 && (
        <div className="mx-4 mb-3 rounded-lg bg-brand/5 border border-brand/15 p-3 space-y-3">
          {today.map((b) => {
            const name = `${b.firstName} ${b.lastName}`;
            return (
              <div key={b.employeeId} className="flex items-center gap-3">
                <Avatars name={name} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {b.department ?? "—"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-brand px-2.5 py-1 text-xs font-medium text-white">
                  Today
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <div className="px-5 pb-4">
          {today.length > 0 && (
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Coming up
            </p>
          )}
          <ul className="divide-y">
            {upcoming.map((b) => {
              const name = `${b.firstName} ${b.lastName}`;
              return (
                <li
                  key={b.employeeId}
                  className="flex items-center gap-3 py-2.5"
                >
                  <Avatars name={name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{name}</p>
                    {b.department && (
                      <p className="truncate text-xs text-muted-foreground">
                        {b.department}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {whenLabel(b.daysAway, b.nextOccurrence)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
