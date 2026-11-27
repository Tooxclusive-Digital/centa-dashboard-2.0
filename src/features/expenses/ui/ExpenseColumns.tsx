import type { ColumnDef } from "@tanstack/react-table";

import { DetailRow, formatDay } from "@/app/dashboard/performance/_components/detail-row";
import { moneyColumn } from "@/features/reports/ui/report-columns";
import { ApprovalReviewSheet } from "@/shared/ui/approval-review-sheet";
import { Avatars } from "@/shared/ui/avatars";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import { CheckCircleIcon, ExternalLinkIcon, PencilIcon, TrashIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import { formatCurrency } from "@/shared/utils/formatCurrency";

import { ExpenseModal } from "./ExpenseModal";

export type Expense = {
  id: string;
  requester: string;
  date: string;
  category: string;
  purpose: string;
  amount: string;
  status: "requested" | "pending" | "paid" | "rejected";
  submittedAt?: string;
  approvedBy?: string;
  receiptUrl?: string;
  paymentMethod?: string;
  employeeId: string;
};

export const ExpenseColumns: ColumnDef<Expense>[] = [
  {
    accessorKey: "requester",
    header: ({ column }) => <SortHeader column={column} label="Requester" />,
    cell: ({ row }) => (
      <div className="flex items-center gap-2.5">
        <Avatars name={row.original.requester} size="sm" />
        <span className="font-medium capitalize text-ink">{row.original.requester}</span>
      </div>
    ),
  },
  {
    accessorKey: "submittedAt",
    header: ({ column }) => <SortHeader column={column} label="Submitted" />,
    cell: ({ row }) => <span className="whitespace-nowrap">{formatDay(row.original.submittedAt)}</span>,
  },
  { accessorKey: "category", header: "Category" },
  {
    accessorKey: "purpose",
    header: "Purpose",
    cell: ({ row }) => <div className="max-w-[220px] truncate text-ink-2">{row.original.purpose}</div>,
  },
  moneyColumn<Expense>("amount", "Amount"),
  {
    accessorKey: "approvedBy",
    header: "Approved by",
    cell: ({ row }) => row.original.approvedBy || "–",
  },
  {
    accessorKey: "status",
    header: ({ column }) => <SortHeader column={column} label="Status" />,
    cell: ({ row }) => <StatusBadge status={row.original.status as StatusBadgeProps["status"]} />,
  },
  {
    id: "actions",
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => {
      const expense = row.original;
      return (
        <RowActions
          actions={[
            expense.status === "requested" && {
              label: "Review",
              icon: CheckCircleIcon,
              host: (
                <ApprovalReviewSheet
                  title="Review reimbursement"
                  noun="Reimbursement"
                  statusPath={`/api/expenses/${expense.id}/approval-status`}
                  approvePath={`/api/expenses/${expense.id}/approve`}
                  refetchKey="expenses"
                  summary={
                    <dl>
                      <DetailRow label="Requester">
                        <span className="capitalize">{expense.requester}</span>
                      </DetailRow>
                      <DetailRow label="Amount">{formatCurrency(Number(expense.amount))}</DetailRow>
                      <DetailRow label="Category">{expense.category}</DetailRow>
                      <DetailRow label="Purpose">{expense.purpose}</DetailRow>
                      <DetailRow label="Payment method">{expense.paymentMethod || "–"}</DetailRow>
                    </dl>
                  }
                />
              ),
            },
            {
              label: "Edit",
              icon: PencilIcon,
              host: <ExpenseModal initialData={expense} id={expense.id} isEditing />,
            },
            expense.receiptUrl
              ? { label: "View receipt", icon: ExternalLinkIcon, href: expense.receiptUrl, external: true }
              : null,
            {
              label: "Delete",
              icon: TrashIcon,
              destructive: true,
              host: <DeleteIconDialog itemId={expense.id} type="expenses" />,
            },
          ]}
        />
      );
    },
  },
];
