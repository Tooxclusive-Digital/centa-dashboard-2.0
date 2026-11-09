"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import Link from "next/link";

import { cn } from "@/lib/utils";
import type { Employee } from "@/types/employees.type";
import { focusRing } from "@/shared/ui/focus-ring";
import { ArrowRightIcon, SearchIcon } from "@/shared/ui/icons";
import { PersonAvatar } from "@/shared/ui/person-avatar";
import { TableRow } from "@/shared/ui/table";

import { humanize, toDate } from "../model/format";
import { Skeleton } from "@/shared/ui/dashboard-card";

const STATUS_TONES: Record<string, string> = {
  active: "bg-success-soft text-success-ink",
  onboarding: "bg-primary-soft text-primary",
  probation: "bg-warning-soft text-warning-ink",
  on_leave: "bg-warning-soft text-warning-ink",
  leave: "bg-warning-soft text-warning-ink",
};
const NEUTRAL = "bg-[#F1F3F5] text-ink-2";

function StatusBadge({ status }: { status?: string }) {
  if (!status) return null;
  const key = status.toLowerCase();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12.5px] font-semibold",
        STATUS_TONES[key] ?? NEUTRAL,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {humanize(status)}
    </span>
  );
}

const PREVIEW_ROWS = 5;

/** Newest people first, with a quick filter; "View all" goes to Employees. */
export function EmployeesPreviewCard({
  employees,
  loading,
}: {
  employees?: Employee[];
  loading: boolean;
}) {
  const [query, setQuery] = useState("");
  const all = useMemo(() => employees ?? [], [employees]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all
      .filter((e) => {
        if (!q) return true;
        const name = e.name || `${e.firstName ?? ""} ${e.lastName ?? ""}`;
        return [name, e.email, e.jobRole, e.department]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      })
      .slice()
      .sort((a, b) => {
        const da = toDate(a.employmentStartDate)?.getTime() ?? 0;
        const db = toDate(b.employmentStartDate)?.getTime() ?? 0;
        return db - da;
      })
      .slice(0, PREVIEW_ROWS);
  }, [all, query]);

  return (
    <section
      aria-labelledby="home-employees"
      className="flex flex-col overflow-hidden rounded-[20px] border border-line-soft bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5 max-sm:px-[18px] max-sm:py-4">
        <div className="flex items-baseline gap-2.5">
          <h2 id="home-employees" className="text-base font-semibold text-ink">
            Employees
          </h2>
          {all.length ? (
            <span className="text-[13px] text-ink-3">
              {all.length} {all.length === 1 ? "person" : "people"}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex h-10 items-center gap-2 rounded-[10px] border-[1.5px] border-[#E1E5E9] px-3 text-ink-3 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/14 max-sm:hidden">
            <SearchIcon className="size-4" strokeWidth={2} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Filter employees"
              placeholder="Search employees"
              className="w-44 border-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-4"
            />
          </label>
          <Link
            href="/dashboard/employees"
            className={cn(
              "inline-flex h-10 items-center rounded-[10px] border-[1.5px] border-line px-3.5 text-sm font-semibold text-ink no-underline transition-colors hover:bg-[#F3F5F7] hover:text-ink",
              focusRing,
            )}
          >
            View all
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3 px-6 pb-6">
          {Array.from({ length: PREVIEW_ROWS }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className="border-t border-[#EEF1F3] px-6 py-10 text-center text-sm text-ink-3">
          {query ? "No one matches that search." : "No employees yet."}
        </p>
      ) : (
        <>
          {/* Phones: a tappable list. */}
          <ul className="sm:hidden">
            {rows.map((e) => {
              const name = e.name || `${e.firstName} ${e.lastName}`;
              return (
                <li key={e.id} className="border-t border-[#EEF1F3]">
                  <Link
                    href={`/dashboard/employees/${e.id}`}
                    className={cn(
                      "flex items-center gap-3 px-[18px] py-3 text-ink no-underline hover:bg-[#F8FAFB] hover:text-ink",
                      focusRing,
                    )}
                  >
                    <PersonAvatar name={name} size="md" />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-semibold">{name}</span>
                      <span className="truncate text-[12.5px] text-ink-3">
                        {[e.jobRole, e.department].filter(Boolean).join(" · ") || e.email}
                      </span>
                    </span>
                    <StatusBadge status={e.employmentStatus} />
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Tablet and up: a table. */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead>
                <tr className="border-y border-[#EEF1F3] bg-[#F8FAFB]">
                  <th scope="col" className="px-6 py-3 text-left text-[13px] font-semibold text-ink-2">Employee</th>
                  <th scope="col" className="px-4 py-3 text-left text-[13px] font-semibold text-ink-2">Job role</th>
                  <th scope="col" className="px-4 py-3 text-left text-[13px] font-semibold text-ink-2">Department</th>
                  <th scope="col" className="px-4 py-3 text-left text-[13px] font-semibold text-ink-2">Start date</th>
                  <th scope="col" className="px-4 py-3 text-left text-[13px] font-semibold text-ink-2">Status</th>
                  <th scope="col" className="w-11 py-3 pl-4 pr-6">
                    <span className="sr-only">Open profile</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => {
                  const name = e.name || `${e.firstName} ${e.lastName}`;
                  const start = toDate(e.employmentStartDate);
                  return (
                    <TableRow key={e.id} className="last:border-0">
                      <td className="px-6 py-3">
                        <span className="flex items-center gap-3">
                          <PersonAvatar name={name} />
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <Link
                              href={`/dashboard/employees/${e.id}`}
                              className={cn("rounded-sm font-semibold text-ink no-underline hover:text-primary", focusRing)}
                            >
                              {name}
                            </Link>
                            <span className="truncate text-[13px] text-ink-3">{e.email}</span>
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-ink">{e.jobRole || "—"}</td>
                      <td className="px-4 py-3 text-ink-2">{e.department || "—"}</td>
                      <td className="px-4 py-3 text-ink-2">{start ? format(start, "d MMM yyyy") : "—"}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={e.employmentStatus} />
                      </td>
                      <td className="py-3 pl-4 pr-6">
                        <Link
                          href={`/dashboard/employees/${e.id}`}
                          aria-label={`Open ${name}’s profile`}
                          className={cn(
                            "flex size-9 items-center justify-center rounded-[10px] text-ink-3 transition-colors hover:bg-[#E9EDF0] hover:text-ink",
                            focusRing,
                          )}
                        >
                          <ArrowRightIcon className="size-[18px]" strokeWidth={2} />
                        </Link>
                      </td>
                    </TableRow>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Link
            href="/dashboard/employees"
            className={cn(
              "flex min-h-12 items-center justify-center border-t border-[#EEF1F3] text-sm font-semibold text-primary no-underline hover:text-primary-hover sm:hidden",
              focusRing,
            )}
          >
            View all employees
          </Link>
        </>
      )}
    </section>
  );
}
