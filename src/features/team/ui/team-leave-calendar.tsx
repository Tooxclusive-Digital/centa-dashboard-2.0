"use client";

import { useMemo } from "react";
import { addDays, format, isWeekend, parseISO } from "date-fns";

import { cn } from "@/lib/utils";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";

import type { TeamLeave } from "../types";

const DAYS = 14;

/** Two weeks of who's off, one row per person. Pending leave is dashed. */
export function TeamLeaveCalendar({ today, leave }: { today: string; leave: TeamLeave[] }) {
  const days = useMemo(() => {
    const start = parseISO(today);
    return Array.from({ length: DAYS }, (_, index) => {
      const date = addDays(start, index);
      return { key: format(date, "yyyy-MM-dd"), date, weekend: isWeekend(date) };
    });
  }, [today]);

  const last = days[days.length - 1].key;
  const rows = useMemo(() => {
    const byPerson = new Map<string, { name: string; requests: TeamLeave[] }>();
    for (const request of leave) {
      if (request.startDate > last || request.endDate < today) continue;
      const row = byPerson.get(request.employeeId) ?? { name: request.name, requests: [] };
      row.requests.push(request);
      byPerson.set(request.employeeId, row);
    }
    return [...byPerson.entries()];
  }, [leave, last, today]);

  return (
    <DashboardCard
      title="Who’s off"
      description="The next two weeks"
      action={
        rows.length ? (
          <span className="flex items-center gap-3 text-[12.5px] text-ink-3">
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-4 rounded-sm bg-primary" />
              Approved
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-4 rounded-sm border border-dashed border-primary bg-primary-soft" />
              Pending
            </span>
          </span>
        ) : undefined
      }
    >
      {rows.length === 0 ? (
        <EmptyNote>Nobody is off in the next two weeks.</EmptyNote>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[640px] table-fixed border-separate border-spacing-0">
            <caption className="sr-only">Team leave for the next two weeks</caption>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 w-36 bg-white pb-2 text-left text-[12.5px] font-medium text-ink-3">
                  Person
                </th>
                {days.map(({ key, date, weekend }) => (
                  <th
                    key={key}
                    scope="col"
                    className={cn(
                      "pb-2 text-center text-[11.5px] font-medium",
                      key === today ? "text-primary" : weekend ? "text-ink-4" : "text-ink-3",
                    )}
                  >
                    <span className="block">{format(date, "EEEEE")}</span>
                    <span className="block tabular-nums">{format(date, "d")}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([employeeId, row]) => (
                <tr key={employeeId}>
                  <th scope="row" className="sticky left-0 z-10 truncate bg-white py-1 pr-3 text-left text-[13.5px] font-medium capitalize text-ink">
                    {row.name}
                  </th>
                  {days.map(({ key, weekend }) => {
                    const request = row.requests.find((r) => r.startDate <= key && r.endDate >= key);
                    const description = request
                      ? `${request.leaveType}, ${request.status === "approved" ? "approved" : "pending"}`
                      : undefined;
                    return (
                      <td key={key} className={cn("h-8 p-0", weekend && "bg-[#F7F9FA]")} title={description}>
                        {request ? (
                          <span
                            className={cn(
                              "mx-px block h-5",
                              request.startDate === key && "ml-1 rounded-l",
                              request.endDate === key && "mr-1 rounded-r",
                              request.status === "approved"
                                ? "bg-primary"
                                : "border-y border-dashed border-primary bg-primary-soft",
                            )}
                          >
                            <span className="sr-only">{description}</span>
                          </span>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardCard>
  );
}
