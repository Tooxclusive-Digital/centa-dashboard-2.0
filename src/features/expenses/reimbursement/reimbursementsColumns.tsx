import type { ColumnDef } from "@tanstack/react-table";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import { EyeIcon, PaperclipIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import { formatCurrency } from "@/shared/utils/formatCurrency";

export type Reimbursement = {
  id: string;
  purpose: string;
  category: string;
  amount: string;
  status: string;
  createdAt: string;
  receiptUrl?: string | null;
};

export const reimbursementAmount = (r: Reimbursement) =>
  formatCurrency(parseFloat(r.amount || "0"));

export const statusOf = (r: Reimbursement) =>
  r.status.toLowerCase() as StatusBadgeProps["status"];

export const reimbursementsColumns: ColumnDef<Reimbursement>[] = [
  {
    accessorKey: "createdAt",
    header: "Date",
    cell: ({ row }) => formatDay(row.original.createdAt),
  },
  {
    accessorKey: "purpose",
    header: "Purpose",
    cell: ({ row }) => <span className="font-semibold text-ink">{row.original.purpose}</span>,
  },
  {
    accessorKey: "category",
    header: "Category",
    cell: ({ row }) => row.original.category || "Other",
  },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ row }) => reimbursementAmount(row.original),
  },
  {
    accessorKey: "receiptUrl",
    header: "Receipt",
    cell: ({ row }) =>
      row.original.receiptUrl ? (
        <a
          href={row.original.receiptUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open receipt"
          data-row-click-ignore
          className="inline-flex text-primary"
        >
          <PaperclipIcon className="size-[18px]" />
        </a>
      ) : (
        <span className="text-ink-3">–</span>
      ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={statusOf(row.original)} />,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[
          { label: "View details", icon: EyeIcon, href: `/ess/reimbursements/${row.original.id}` },
        ]}
      />
    ),
  },
];
