"use client";

import { format, parseISO, startOfYear, subDays, subMonths, subYears, endOfYear } from "date-fns";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { FilterPills } from "@/shared/ui/filter-pills";
import { ArrowDownIcon, ChevronDownIcon } from "@/shared/ui/icons";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

import { useOrgOptions } from "./api";
import { isoDay } from "./format";

/** Department and office, "all" when not filtered. */
export type OrgFilter = { departmentId: string; locationId: string };
export const NO_ORG_FILTER: OrgFilter = { departmentId: "all", locationId: "all" };

function OptionSelect({
  value,
  onChange,
  allLabel,
  label,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  allLabel: string;
  label: string;
  options: { id: string; name: string }[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[190px] bg-white" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{allLabel}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Department and office selects. Each hides when the company has none. */
export function OrgFilters({ value, onChange }: { value: OrgFilter; onChange: (value: OrgFilter) => void }) {
  const { departments, offices } = useOrgOptions();
  return (
    <>
      {departments.length ? (
        <OptionSelect
          label="Department"
          allLabel="All departments"
          value={value.departmentId}
          onChange={(departmentId) => onChange({ ...value, departmentId })}
          options={departments}
        />
      ) : null}
      {offices.length > 1 ? (
        <OptionSelect
          label="Office"
          allLabel="All offices"
          value={value.locationId}
          onChange={(locationId) => onChange({ ...value, locationId })}
          options={offices}
        />
      ) : null}
    </>
  );
}

/** The row of filters above a report. */
export function ReportToolbar({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2.5">{children}</div>;
}

export type MonthsWindow = "6" | "12" | "24" | "36";

export function MonthsPills({ value, onChange }: { value: MonthsWindow; onChange: (value: MonthsWindow) => void }) {
  return (
    <FilterPills
      label="Period"
      value={value}
      onChange={onChange}
      options={[
        { value: "6", label: "6 months" },
        { value: "12", label: "12 months" },
        { value: "24", label: "2 years" },
        { value: "36", label: "3 years" },
      ]}
    />
  );
}

export type RangeKey = "30d" | "3m" | "12m" | "this-year" | "last-year";

/** A named date range as YYYY-MM-DD, ending today at the latest. */
export function rangeOf(key: RangeKey, today = new Date()) {
  const to = isoDay(today);
  switch (key) {
    case "30d":
      return { from: isoDay(subDays(today, 29)), to };
    case "3m":
      return { from: isoDay(subMonths(today, 3)), to };
    case "this-year":
      return { from: isoDay(startOfYear(today)), to };
    case "last-year": {
      const last = subYears(today, 1);
      return { from: isoDay(startOfYear(last)), to: isoDay(endOfYear(last)) };
    }
    default:
      return { from: isoDay(subMonths(today, 12)), to };
  }
}

export function RangePills({ value, onChange }: { value: RangeKey; onChange: (value: RangeKey) => void }) {
  const lastYear = String(new Date().getFullYear() - 1);
  return (
    <FilterPills
      label="Period"
      value={value}
      onChange={onChange}
      options={[
        { value: "30d", label: "30 days" },
        { value: "3m", label: "3 months" },
        { value: "12m", label: "12 months" },
        { value: "this-year", label: "This year" },
        { value: "last-year", label: lastYear },
      ]}
    />
  );
}

/** Rows for a monthly bar chart; the year shows once the range passes a year. */
export function monthRows<T extends { month: string }>(rows: T[]) {
  const long = rows.length > 12;
  return rows.map((row) => {
    const date = parseISO(`${row.month}-01`);
    return {
      ...row,
      label: format(date, long ? "MMM yy" : "MMM"),
      title: format(date, "MMMM yyyy"),
    };
  });
}

/** Downloads what the report shows. One file is a button; several, a menu. */
export function CsvMenu({
  files,
  disabled,
}: {
  files: { label: string; download: () => void }[];
  disabled?: boolean;
}) {
  if (files.length === 1) {
    return (
      <Button variant="outline" onClick={files[0].download} disabled={disabled}>
        <ArrowDownIcon />
        Export CSV
      </Button>
    );
  }
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={disabled}>
          <ArrowDownIcon />
          Export CSV
          <ChevronDownIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="min-w-[200px]">
        {files.map((file) => (
          <DropdownMenuItem key={file.label} onSelect={file.download}>
            {file.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A short table inside a card: no search, no pages. */
export function SimpleTable<T>({
  caption,
  rows,
  rowKey,
  columns,
}: {
  caption: string;
  rows: T[];
  rowKey: (row: T, index: number) => string;
  columns: { header: string; cell: (row: T) => React.ReactNode; numeric?: boolean }[];
}) {
  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="w-full min-w-[360px] text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line-soft text-left text-[13px] text-ink-3">
            {columns.map((c) => (
              <th
                key={c.header}
                scope="col"
                className={cn("px-1 pb-2.5 font-medium", c.numeric && "text-right")}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row, index)} className="border-b border-line-soft last:border-0">
              {columns.map((c, i) => (
                <td
                  key={c.header}
                  className={cn(
                    "px-1 py-2.5",
                    i === 0 ? "text-ink" : "text-ink-2",
                    c.numeric && "text-right tabular-nums",
                  )}
                >
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Ranked people with a count, such as the most thanked. */
export function PeopleList({
  people,
  unit,
}: {
  people: { employeeId: string; name: string; department: string | null; count: number }[];
  unit: string;
}) {
  return (
    <ol className="flex flex-col">
      {people.map((person, index) => (
        <li
          key={person.employeeId}
          className="flex items-center gap-3 border-b border-line-soft py-2.5 last:border-0"
        >
          <span className="w-5 shrink-0 text-right text-[13px] tabular-nums text-ink-3">{index + 1}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-ink">{person.name}</span>
            {person.department ? (
              <span className="block truncate text-[13px] text-ink-3">{person.department}</span>
            ) : null}
          </span>
          <span className="shrink-0 text-sm tabular-nums text-ink-2">
            {person.count} {person.count === 1 ? unit : `${unit}s`}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Dims the report while new filters load over the old figures. */
export function Refreshing({ busy, children }: { busy: boolean; children: React.ReactNode }) {
  return (
    <div aria-busy={busy} className={cn("flex flex-col gap-5 transition-opacity", busy && "opacity-60")}>
      {children}
    </div>
  );
}

export function PeopleReportSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4 sm:gap-5 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[108px] rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-[340px] rounded-[20px]" />
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2">
        <Skeleton className="h-[280px] rounded-[20px]" />
        <Skeleton className="h-[280px] rounded-[20px]" />
      </div>
    </div>
  );
}

/** An empty list under a heading that already names it. */
export function EmptyBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line-soft bg-white px-5">
      <EmptyNote>{children}</EmptyNote>
    </div>
  );
}

export const TILE_GRID = "grid grid-cols-2 gap-4 sm:gap-5 xl:grid-cols-4";
export const PAIR_GRID = "grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2";
