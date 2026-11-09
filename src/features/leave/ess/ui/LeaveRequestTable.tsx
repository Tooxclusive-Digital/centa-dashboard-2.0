"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { FilterPills, type FilterPill } from "@/shared/ui/filter-pills";
import { MobileRow } from "@/shared/ui/mobile-row";
import { StatusBadge } from "@/shared/ui/status-badge";

type LeaveRequestRow = {
  requestId: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  status: "pending" | "approved" | "rejected";
  reason: string;
};

type Filter = "all" | LeaveRequestRow["status"];

const columns: ColumnDef<LeaveRequestRow>[] = [
  {
    accessorKey: "leaveType",
    header: "Leave type",
    cell: ({ row }) => <span className="font-semibold text-ink">{row.original.leaveType}</span>,
  },
  {
    accessorKey: "startDate",
    header: "Start date",
    cell: ({ row }) => formatDay(row.original.startDate),
  },
  {
    accessorKey: "endDate",
    header: "End date",
    cell: ({ row }) => formatDay(row.original.endDate),
  },
  { accessorKey: "reason", header: "Reason" },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
];

function LeaveRequestsMobileRow({ row }: DataTableMobileRowProps<LeaveRequestRow>) {
  const request = row.original;
  return (
    <MobileRow
      title={request.leaveType}
      subtitle={`${formatDay(request.startDate)} – ${formatDay(request.endDate)}`}
      trailing={<StatusBadge status={request.status} />}
      details={request.reason ? [{ label: "Reason", value: request.reason }] : undefined}
    />
  );
}

export default function LeaveRequestTable({ data }: { data: LeaveRequestRow[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const count = (status: LeaveRequestRow["status"]) =>
    data.filter((row) => row.status.toLowerCase() === status).length;

  const options: FilterPill<Filter>[] = [
    { value: "all", label: "All", count: data.length },
    { value: "pending", label: "Pending", count: count("pending") },
    { value: "approved", label: "Approved", count: count("approved") },
    { value: "rejected", label: "Rejected", count: count("rejected") },
  ];

  return (
    <DataTable
      columns={columns}
      data={filter === "all" ? data : data.filter((r) => r.status.toLowerCase() === filter)}
      mobileRow={LeaveRequestsMobileRow}
      hideTableOnMobile
      toolbarLeft={
        <FilterPills value={filter} onChange={setFilter} options={options} label="Filter by status" />
      }
    />
  );
}
