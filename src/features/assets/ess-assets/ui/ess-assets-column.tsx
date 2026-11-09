import type { ColumnDef } from "@tanstack/react-table";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileRow } from "@/shared/ui/mobile-row";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

import { AssetRequest } from "../../asset-requests/types/asset-request.type";

const statusOf = (request: AssetRequest) =>
  request.status.toLowerCase() as StatusBadgeProps["status"];

export const essAssetsColumns: ColumnDef<AssetRequest>[] = [
  {
    accessorKey: "assetType",
    header: "Type",
    cell: ({ row }) => <span className="font-semibold text-ink">{row.original.assetType}</span>,
  },
  { accessorKey: "purpose", header: "Purpose" },
  {
    accessorKey: "requestDate",
    header: "Submitted",
    cell: ({ row }) => formatDay(row.original.requestDate),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={statusOf(row.original)} />,
  },
  {
    id: "rejectionReason",
    header: "Reason",
    cell: ({ row }) =>
      row.original.status.toLowerCase() === "rejected"
        ? row.original.rejectionReason || "–"
        : null,
  },
];

export function AssetRequestMobileRow({ row }: DataTableMobileRowProps<AssetRequest>) {
  const request = row.original;
  return (
    <MobileRow
      title={request.assetType}
      subtitle={`Submitted ${formatDay(request.requestDate)}`}
      trailing={<StatusBadge status={statusOf(request)} />}
      details={[
        { label: "Purpose", value: request.purpose },
        ...(request.status.toLowerCase() === "rejected" && request.rejectionReason
          ? [{ label: "Reason", value: request.rejectionReason }]
          : []),
      ]}
    />
  );
}
