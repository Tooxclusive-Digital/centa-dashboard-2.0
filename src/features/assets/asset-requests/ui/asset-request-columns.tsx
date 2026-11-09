"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { DetailRow, formatDay } from "@/app/dashboard/performance/_components/detail-row";
import type { AssetRequest } from "@/features/assets/asset-requests/types/asset-request.type";
import { ApprovalReviewSheet } from "@/shared/ui/approval-review-sheet";
import { Avatars } from "@/shared/ui/avatars";
import { Badge } from "@/shared/ui/badge";
import { CheckCircleIcon, UserIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

export const AssetRequestColumns: ColumnDef<AssetRequest>[] = [
  {
    accessorKey: "employeeName",
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    cell: ({ row }) => {
      const name = row.original.employeeName || "Unknown";
      return (
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatars name={name} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium capitalize text-ink">{name}</p>
            <p className="truncate text-[13px] text-ink-3">{row.original.employeeEmail}</p>
          </div>
        </div>
      );
    },
  },
  { accessorKey: "assetType", header: "Asset type" },
  {
    accessorKey: "purpose",
    header: "Purpose",
    cell: ({ row }) => <div className="max-w-[260px] truncate text-ink-2">{row.original.purpose}</div>,
  },
  {
    accessorKey: "urgency",
    header: "Urgency",
    cell: ({ row }) => {
      const urgency = row.original.urgency;
      return (
        <Badge variant={urgency === "Critical" ? "rejected" : urgency === "High" ? "pending" : "approved"}>
          {urgency}
        </Badge>
      );
    },
  },
  {
    accessorKey: "requestDate",
    header: ({ column }) => <SortHeader column={column} label="Requested" />,
    cell: ({ row }) => <span className="whitespace-nowrap">{formatDay(row.original.requestDate)}</span>,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status as StatusBadgeProps["status"]} />,
  },
  {
    id: "actions",
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => {
      const request = row.original;
      const open = request.status !== "approved" && request.status !== "rejected";
      return (
        <RowActions
          actions={[
            open && {
              label: "Review",
              icon: CheckCircleIcon,
              host: (
                <ApprovalReviewSheet
                  title="Review asset request"
                  noun="Asset request"
                  statusPath={`/api/asset-requests/${request.id}/approval-status`}
                  approvePath={`/api/asset-requests/${request.id}/approve`}
                  refetchKey="asset-requests"
                  summary={
                    <dl>
                      <DetailRow label="Employee">
                        <span className="capitalize">{request.employeeName || "Unknown"}</span>
                      </DetailRow>
                      <DetailRow label="Asset type">{request.assetType}</DetailRow>
                      <DetailRow label="Purpose">{request.purpose}</DetailRow>
                      <DetailRow label="Urgency">{request.urgency}</DetailRow>
                      <DetailRow label="Requested">{formatDay(request.requestDate)}</DetailRow>
                    </dl>
                  }
                />
              ),
            },
            {
              label: "View employee",
              icon: UserIcon,
              href: `/dashboard/employees/${request.employeeId}`,
            },
          ]}
        />
      );
    },
  },
];
