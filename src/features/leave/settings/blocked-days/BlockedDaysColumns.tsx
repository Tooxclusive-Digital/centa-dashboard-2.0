import { RowActions } from "@/shared/ui/row-actions";
import { PencilIcon, TrashIcon } from "@/shared/ui/icons";
import { BlockedDay } from "@/types/blockedDays.type";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { BlockedDaysModal } from "./BlockedDaysModal";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";

const roleLabels: Record<string, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  hr_manager: "HR Manager",
  hr_assistant: "HR Assistant",
  recruiter: "Recruiter",
  payroll_specialist: "Payroll Specialist",
  benefits_admin: "Benefits Admin",
  finance_manager: "Finance Manager",
  employee: "Employee",
  manager: "Manager",
};

export const BlockedDaysColumns: ColumnDef<BlockedDay>[] = [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => (
      <span className="font-medium">{row.original.name || "—"}</span>
    ),
  },
  {
    accessorKey: "date",
    header: "Blocked date",
    cell: ({ row }) => (
      <span className="font-medium">
        {format(new Date(row.original.date), "d MMM yyyy")}
      </span>
    ),
  },
  {
    accessorKey: "createdBy",
    header: "Created by",
    cell: ({ row }) => (
      <span className="text-ink-3">
        {row.original.createdBy
          ? roleLabels[row.original.createdBy] || row.original.createdBy
          : "—"}
      </span>
    ),
  },
  {
    accessorKey: "reason",
    header: "Reason",
    cell: ({ row }) => (
      <span className="text-ink-3">
        {row.original.reason || "—"}
      </span>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Created at",
    cell: ({ row }) => (
      <span className="text-ink-3">
        {format(new Date(row.original.createdAt), "d MMM yyyy")}
      </span>
    ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[
          { label: "Edit", icon: PencilIcon, host: <BlockedDaysModal isEditing initialData={row.original} id={row.original.id} /> },
          { label: "Delete", icon: TrashIcon, destructive: true, host: <DeleteIconDialog itemId={row.original.id} type="blocked-days" /> },
        ]}
      />
    ),
  },
];
