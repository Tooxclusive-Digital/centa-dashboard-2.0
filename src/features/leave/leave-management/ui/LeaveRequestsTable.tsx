"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";

import type { Leave } from "@/features/leave/types/leave.type";
import { Avatars } from "@/shared/ui/avatars";
import { DataTable } from "@/shared/ui/data-table";
import { FilterPills } from "@/shared/ui/filter-pills";
import { CheckCircleIcon, UserIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

import EditRequestModal from "./EditRequestModal";

type Filter = "all" | "pending" | "approved" | "rejected";

function ReviewAction({ request }: { request: Leave }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <RowActions
        actions={[
          { label: "Review", icon: CheckCircleIcon, onSelect: () => setOpen(true) },
          request.employeeId
            ? { label: "View their leave", icon: UserIcon, href: `/dashboard/employees/${request.employeeId}?tab=leave` }
            : null,
        ]}
      />
      {open ? (
        <EditRequestModal
          isOpen={open}
          onClose={() => setOpen(false)}
          id={request.requestId}
          request={request}
        />
      ) : null}
    </>
  );
}

const columns: ColumnDef<Leave>[] = [
  {
    accessorKey: "employeeName",
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    cell: ({ row }) => (
      <div className="flex min-w-0 items-center gap-2.5">
        {Avatars({ name: row.original.employeeName })}
        <div className="min-w-0">
          <div className="truncate font-medium capitalize text-ink">{row.original.employeeName}</div>
          {row.original.department ? (
            <div className="truncate text-[13px] text-ink-3">{row.original.department}</div>
          ) : null}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "startDate",
    header: ({ column }) => <SortHeader column={column} label="Dates" />,
    cell: ({ row }) => {
      const { startDate, endDate, totalDays } = row.original;
      const days = Number(totalDays);
      return (
        <div className="whitespace-nowrap">
          <div className="text-ink">
            {format(parseISO(startDate), "d MMM")} – {format(parseISO(endDate), "d MMM yyyy")}
          </div>
          <div className="text-[13px] text-ink-3">
            {days} {days === 1 ? "day" : "days"}
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "leaveType",
    header: "Type",
    cell: ({ row }) => <span className="capitalize">{row.original.leaveType}</span>,
  },
  {
    accessorKey: "reason",
    header: "Reason",
    cell: ({ row }) => (
      <div className="max-w-[240px] truncate text-ink-2">{row.original.reason || "–"}</div>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <StatusBadge status={row.original.status?.toLowerCase() as StatusBadgeProps["status"]} />
    ),
  },
  {
    id: "actions",
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <ReviewAction request={row.original} />,
  },
];

export function LeaveRequestsTable({ data }: { data: Leave[] }) {
  const count = (status: string) => data.filter((leave) => leave.status === status).length;
  const [filter, setFilter] = useState<Filter>(count("pending") ? "pending" : "all");

  const rows = useMemo(
    () => (filter === "all" ? data : data.filter((leave) => leave.status === filter)),
    [data, filter],
  );

  return (
    <DataTable
      columns={columns}
      data={rows}
      filterKey="employeeName"
      filterPlaceholder="Search employees"
      defaultSorting={[{ id: "startDate", desc: true }]}
      toolbarLeft={
        <FilterPills
          label="Filter by status"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: data.length },
            { value: "pending", label: "Pending", count: count("pending") },
            { value: "approved", label: "Approved", count: count("approved") },
            { value: "rejected", label: "Rejected", count: count("rejected") },
          ]}
        />
      }
    />
  );
}
