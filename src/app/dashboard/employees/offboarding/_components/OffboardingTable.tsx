"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import { Search } from "lucide-react";

import { Avatars } from "@/shared/ui/avatars";
import { DataTable } from "@/shared/ui/data-table";
import { Input } from "@/shared/ui/input";
import { MobileRow } from "@/shared/ui/mobile-row";
import { Progress } from "@/shared/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatusBadge } from "@/shared/ui/status-badge";
import { OffboardingSession } from "@/types/offboarding/offboarding.type";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";

import DownloadRecordMenu from "./DownloadRecordMenu";
import { formatDate, lastDayNote, offboardingStage } from "./offboarding-dates";

const pageFor = (row: OffboardingSession) => `/dashboard/employees/offboarding/${row.id}`;

function Stage({ row }: { row: OffboardingSession }) {
  const stage = offboardingStage(row.status, row.left);
  return row.left ? (
    <StatusBadge status="archived" label="Left" />
  ) : (
    <StatusBadge status={stage.badge} label={stage.label} />
  );
}

const columns: ColumnDef<OffboardingSession>[] = [
  {
    accessorKey: "employeeName",
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    // Role and department sit under the name: they say who this was.
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <Avatars name={row.original.employeeName} src={row.original.avatarUrl} />
        <div className="min-w-0">
          <div className="truncate font-medium capitalize">{row.original.employeeName}</div>
          <div className="truncate text-xs text-ink-3">
            {[row.original.jobRole, row.original.department].filter(Boolean).join(" · ")}
          </div>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "terminationDate",
    header: ({ column }) => <SortHeader column={column} label="Last day" />,
    cell: ({ row }) => (
      <div className="whitespace-nowrap">
        <div className="text-sm">{formatDate(row.original.terminationDate)}</div>
        <div className="text-xs text-ink-3">
          {lastDayNote(row.original.terminationDate, row.original.left)}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "terminationType",
    header: "Exit",
    // Type is the fact; reason qualifies it: "Fired, for misconduct".
    cell: ({ row }) => (
      <div className="min-w-0">
        <div className="text-sm">{row.original.terminationType ?? "–"}</div>
        {row.original.terminationReason &&
        row.original.terminationReason !== "No Reason Provided" ? (
          <div className="truncate text-xs text-ink-3">{row.original.terminationReason}</div>
        ) : null}
      </div>
    ),
  },
  {
    id: "progress",
    header: "Tasks",
    cell: ({ row }) => {
      const { completed, total, percent } = row.original.progress;
      return total ? (
        <div className="w-32">
          <Progress value={percent} className="h-1.5" />
          <div className="mt-1.5 whitespace-nowrap text-xs tabular-nums text-ink-3">
            {completed} of {total}
          </div>
        </div>
      ) : (
        <span className="text-xs text-ink-3">–</span>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <Stage row={row.original} />,
  },
  {
    id: "record",
    header: () => <div className="text-right">Record</div>,
    cell: ({ row }) => (
      <div className="flex justify-end" data-row-click-ignore>
        <DownloadRecordMenu
          employeeId={row.original.employeeId}
          employeeName={row.original.employeeName}
        />
      </div>
    ),
  },
];

function OffboardingMobileRow({ row }: DataTableMobileRowProps<OffboardingSession>) {
  const item = row.original;
  return (
    <MobileRow
      href={pageFor(item)}
      title={item.employeeName}
      subtitle={`${formatDate(item.terminationDate)} · ${lastDayNote(item.terminationDate, item.left)}`}
      trailing={<Stage row={item} />}
    />
  );
}

const FILTERS = [
  { value: "all", label: "All" },
  { value: "open", label: "Still here" },
  { value: "done", label: "Tasks done" },
  { value: "left", label: "Left" },
] as const;
type Filter = (typeof FILTERS)[number]["value"];

const matches = (item: OffboardingSession, filter: Filter) =>
  filter === "all"
    ? true
    : filter === "left"
      ? item.left
      : filter === "done"
        ? !item.left && item.status === "completed"
        : !item.left;

export default function OffboardingEmployeesTable({
  data,
}: {
  data: OffboardingSession[] | undefined;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = (data ?? []).filter(
    (item) =>
      matches(item, filter) &&
      (!q ||
        item.employeeName?.toLowerCase().includes(q) ||
        item.jobRole?.toLowerCase().includes(q) ||
        item.department?.toLowerCase().includes(q)),
  );

  const total = data?.length ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Count first: "showing 6 of 30" is what you check before trusting the list. */}
        <p className="text-sm text-ink-3">
          {filtered.length === total
            ? `${total} offboarding${total === 1 ? "" : "s"}`
            : `Showing ${filtered.length} of ${total}`}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, role or department"
              aria-label="Search offboardings"
              className="w-[260px] pl-8"
            />
          </div>
          <Select value={filter} onValueChange={(v) => setFilter(v as Filter)}>
            <SelectTrigger className="w-[160px]" aria-label="Show">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FILTERS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <DataTable showSearch={false}
        columns={columns}
        data={filtered}
        onRowClick={(item) => router.push(pageFor(item))}
        mobileRow={OffboardingMobileRow}
      />
    </div>
  );
}
