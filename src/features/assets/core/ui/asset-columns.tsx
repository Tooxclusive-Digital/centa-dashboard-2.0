import type { ColumnDef } from "@tanstack/react-table";

import type { Asset } from "@/features/assets/core/types/asset.type";
import { moneyColumn } from "@/features/reports/ui/report-columns";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import { EyeIcon, PencilIcon, TrashIcon, UserPlusIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import { calculateDepreciatedValue } from "@/shared/utils/calculateDepreciatedValue";
import { formatCurrency } from "@/shared/utils/formatCurrency";

import { AssignAssetModal } from "./asset-assign-modal";
import { AssetDetailSheet } from "./asset-details";
import AssetStatusSelect from "./asset-status-select";

export const AssetColumns: ColumnDef<Asset>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Asset" />,
    cell: ({ row }) => (
      <div className="min-w-0">
        <p className="truncate font-medium text-ink">{row.original.name}</p>
        <p className="truncate text-[13px] text-ink-3">
          {[row.original.internalId, row.original.modelName].filter(Boolean).join(" · ") || "–"}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "assignedTo",
    header: "Assigned to",
    cell: ({ row }) =>
      row.original.employeeId ? (
        <div className="min-w-0">
          <p className="truncate font-medium capitalize text-ink">{row.original.assignedTo}</p>
          {row.original.assignedEmail ? (
            <p className="truncate text-[13px] text-ink-3">{row.original.assignedEmail}</p>
          ) : null}
        </div>
      ) : (
        <span className="text-ink-3">Unassigned</span>
      ),
  },
  {
    accessorKey: "category",
    header: ({ column }) => <SortHeader column={column} label="Category" />,
  },
  moneyColumn<Asset>("purchasePrice", "Purchase price"),
  {
    id: "currentValue",
    accessorFn: (asset) =>
      asset.usefulLifeYears
        ? calculateDepreciatedValue({
            purchasePrice: Number(asset.purchasePrice),
            purchaseDate: asset.purchaseDate,
            usefulLifeYears: Number(asset.usefulLifeYears),
          })
        : Number(asset.purchasePrice),
    header: () => <div className="whitespace-nowrap text-right">Current value</div>,
    cell: ({ row, getValue }) => {
      const price = Number(row.original.purchasePrice);
      const value = getValue<number>();
      const drop = price ? Math.round(((price - value) / price) * 100) : 0;
      return (
        <div className="whitespace-nowrap text-right tabular-nums">
          {formatCurrency(value)}
          {drop ? <span className="ml-1.5 text-[13px] text-ink-3">−{drop}%</span> : null}
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <AssetStatusSelect assetId={row.original.id} status={row.original.status} />,
  },
  {
    accessorKey: "location",
    header: ({ column }) => <SortHeader column={column} label="Location" />,
  },
  {
    id: "actions",
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[
          { label: "View details", icon: EyeIcon, host: <AssetDetailSheet asset={row.original} /> },
          !row.original.employeeId && {
            label: "Assign",
            icon: UserPlusIcon,
            host: <AssignAssetModal assetId={row.original.id} />,
          },
          {
            label: "Edit",
            icon: PencilIcon,
            href: `/dashboard/assets/${row.original.id}/edit`,
          },
          {
            label: "Delete",
            icon: TrashIcon,
            destructive: true,
            host: <DeleteIconDialog itemId={row.original.id} type="assets" />,
          },
        ]}
      />
    ),
  },
];
