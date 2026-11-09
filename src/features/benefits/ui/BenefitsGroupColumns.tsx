import type { ColumnDef } from "@tanstack/react-table";

import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import { PencilIcon, TrashIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import type { BenefitGroup } from "@/types/benefits.type";


export const BenefitsGroupColumns: ColumnDef<BenefitGroup>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Group" />,
    cell: ({ row }) => <span className="font-medium capitalize text-ink">{row.original.name}</span>,
  },
  {
    accessorKey: "description",
    header: "Description",
    cell: ({ row }) => <div className="max-w-[320px] truncate text-ink-2">{row.original.description || "–"}</div>,
  },
  {
    accessorKey: "rules",
    header: "Eligibility",
    cell: ({ row }) => {
      const rules = row.original.rules as
        | { minAge?: number; minMonths?: number; onlyConfirmed?: boolean }
        | undefined;
      const items = [
        rules?.onlyConfirmed ? "Confirmed staff only" : null,
        rules?.minMonths ? `${rules.minMonths}+ months` : null,
        rules?.minAge ? `Age ${rules.minAge}+` : null,
      ].filter(Boolean);
      return <span className="text-ink-2">{items.join(", ") || "Everyone"}</span>;
    },
  },
  {
    id: "actions",
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[
          {
            label: "Edit",
            icon: PencilIcon,
            href: `/dashboard/benefits/groups/${row.original.id}/edit`,
          },
          {
            label: "Delete",
            icon: TrashIcon,
            destructive: true,
            host: <DeleteIconDialog itemId={row.original.id} type="benefit-groups" />,
          },
        ]}
      />
    ),
  },
];
