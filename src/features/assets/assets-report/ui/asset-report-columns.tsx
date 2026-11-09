"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import type { AssetReport } from "@/features/assets/assets-report/types/asset-report.type";
import { Avatars } from "@/shared/ui/avatars";
import { PencilIcon, UserIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

import { AssetReportModal } from "./asset-report-modal";

export const AssetReportColumns: ColumnDef<AssetReport>[] = [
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
  { accessorKey: "assetName", header: ({ column }) => <SortHeader column={column} label="Asset" /> },
  {
    accessorKey: "reportType",
    header: "Type",
    cell: ({ row }) => <span className="capitalize">{row.original.reportType}</span>,
  },
  {
    accessorKey: "description",
    header: "Description",
    cell: ({ row }) => <div className="max-w-[260px] truncate text-ink-2">{row.original.description || "–"}</div>,
  },
  {
    accessorKey: "reportedAt",
    header: ({ column }) => <SortHeader column={column} label="Reported" />,
    cell: ({ row }) => <span className="whitespace-nowrap">{formatDay(row.original.reportedAt)}</span>,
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
    cell: ({ row }) => (
      <RowActions
        actions={[
          {
            label: "Update report",
            icon: PencilIcon,
            host: (
              <AssetReportModal
                id={row.original.id}
                initialStatus={row.original.status}
                initialAssetStatus={row.original.assetStatus}
              />
            ),
          },
          {
            label: "View employee",
            icon: UserIcon,
            href: `/dashboard/employees/${row.original.employeeId}`,
          },
        ]}
      />
    ),
  },
];
