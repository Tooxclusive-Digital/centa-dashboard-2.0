"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import { DataTable } from "@/shared/ui/data-table";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { ChevronsUpDown, Search } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Avatars } from "@/shared/ui/avatars";
import { OffboardingSession } from "@/types/offboarding/offboarding.type";
import { formatSource } from "@/shared/utils/formatSource";
import OffboardingChecklistModal from "./OffboardingChecklistModal";
import DownloadRecordMenu from "./DownloadRecordMenu";

const columns: ColumnDef<OffboardingSession>[] = [
  {
    accessorKey: "employeeName",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="px-0 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Employee <ChevronsUpDown className="ml-1 h-4 w-4" />
      </Button>
    ),
    // Role and department live under the name rather than in their own
    // columns: they identify who this was, and three separate columns of
    // "Sales / Customer Service · Sales" was mostly repetition.
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        {Avatars({ name: row.original.employeeName })}
        <div className="min-w-0">
          <div className="font-medium capitalize truncate">
            {row.original.employeeName}
          </div>
          <div className="text-xs text-muted-foreground truncate">
            {row.original.jobRole}
            {row.original.department ? ` · ${row.original.department}` : ""}
          </div>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "terminationType",
    header: "Exit",
    // Type is the fact; reason qualifies it. Stacked, they read as one
    // statement — "Fired, for misconduct" — instead of two columns the eye
    // has to join up.
    cell: ({ row }) => (
      <div className="min-w-0">
        <div className="text-sm">{row.original.terminationType}</div>
        {row.original.terminationReason &&
          row.original.terminationReason !== "No Reason Provided" && (
            <div className="text-xs text-muted-foreground truncate">
              {row.original.terminationReason}
            </div>
          )}
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as OffboardingSession["status"];
      const variant =
        status === "completed"
          ? "completed"
          : status === "in_progress"
            ? "ongoing"
            : "pending";
      return (
        <Badge variant={variant}>{status ? formatSource(status) : null}</Badge>
      );
    },
  },
  {
    id: "progress",
    header: "Progress",
    cell: ({ row }) => {
      const { checklist, employeeName } = row.original;
      return (
        <OffboardingChecklistModal
          checklist={checklist}
          employeeName={employeeName}
        />
      );
    },
  },
  {
    id: "record",
    header: () => <div className="text-right">Record</div>,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <DownloadRecordMenu
          employeeId={row.original.employeeId}
          employeeName={row.original.employeeName}
        />
      </div>
    ),
  },
];


export default function OffboardingEmployeesTable({
  data,
}: {
  data: OffboardingSession[] | undefined;
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");

  const filteredData = data?.filter((item) => {
    const matchesStatus =
      statusFilter === "all" ? true : item.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.employeeName?.toLowerCase().includes(q) ||
      item.jobRole?.toLowerCase().includes(q) ||
      item.department?.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const total = data?.length ?? 0;
  const shown = filteredData?.length ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Count first: on a list that grows, "showing 6 of 30" is the thing
            you check before trusting what you are looking at. */}
        <p className="text-sm text-muted-foreground">
          {shown === total
            ? `${total} offboarding${total === 1 ? "" : "s"}`
            : `Showing ${shown} of ${total}`}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, role or department"
              className="w-[260px] pl-8"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filteredData ?? []}
        onRowClick={(item) => router.push(`/dashboard/employees/${item.employeeId}`)}
      />
    </div>
  );
}
