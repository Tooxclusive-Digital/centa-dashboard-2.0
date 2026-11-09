import { PencilIcon } from "@/shared/ui/icons";
import { ColumnDef } from "@tanstack/react-table";
import DataTableRowActions from "@/shared/ui/data-table-row-actions";
import { LeavePolicy } from "@/features/leave/types/leave.type";

export const LeavePoliciesColumns: ColumnDef<LeavePolicy>[] = [
  {
    accessorKey: "leaveTypeName",
    header: "Leave type",
    cell: ({ row }) => (
      <div className="capitalize font-medium">{row.original.leaveTypeName}</div>
    ),
  },
  {
    accessorKey: "accrualEnabled",
    header: "Accrual",
    cell: ({ row }) => <p>{row.original.accrualEnabled ? "Yes" : "No"}</p>,
  },
  {
    accessorKey: "accrualFrequency",
    header: "Frequency",
    cell: ({ row }) => (
      <span className="capitalize">{row.original.accrualFrequency || "—"}</span>
    ),
  },
  {
    accessorKey: "accrualAmount",
    header: "Accrual amount",
    cell: ({ row }) => <span>{row.original.accrualAmount || "—"}</span>,
  },
  {
    accessorKey: "allowCarryover",
    header: "Carryover",
    cell: ({ row }) => <div>{row.original.allowCarryover ? "Yes" : "No"}</div>,
  },
  {
    accessorKey: "maxBalance",
    header: "Max balance",
    cell: ({ row }) => <span>{row.original.maxBalance ?? "—"}</span>,
  },
  {
    accessorKey: "isSplittable",
    header: "Splittable",
    cell: ({ row }) => <p>{row.original.isSplittable ? "Yes" : "No"}</p>,
  },
  {
    accessorKey: "genderEligibility",
    header: "Eligibility",
    cell: ({ row }) => (
      <span className="capitalize">
        {row.original.genderEligibility ?? "Any"}
      </span>
    ),
  },
  {
    id: "actions",
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <DataTableRowActions
        row={row}
        basePath="leave-policies"
        getId={(data) => data?.id}
        extraActions={[{ label: "Edit", icon: PencilIcon, href: `/dashboard/leave/settings/types-policies/policies/${row.original.id}/edit` }]}
      />
    ),
  },
];
