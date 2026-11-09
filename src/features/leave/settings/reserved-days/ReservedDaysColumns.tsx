import { RowActions } from "@/shared/ui/row-actions";
import { PencilIcon, TrashIcon } from "@/shared/ui/icons";
import { ReservedDay } from "@/types/reservedDays.type";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { ReservedDaysModal } from "./ReservedDaysModal";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";

const roleLabels: Record<string, string> = {
  super_admin: "Super Admin",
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

export const ReservedDaysColumns: ColumnDef<ReservedDay>[] = [
  {
    accessorKey: "employeeName",
    header: "Employee",
    cell: ({ row }) => (
      <span className="capitalize font-medium">
        {row.original.employeeName}
      </span>
    ),
  },
  {
    accessorKey: "date",
    header: "Reserved date",
    cell: ({ row }) => (
      <span>
        {format(new Date(row.original.startDate), "d MMM yyyy")} –{" "}
        {format(new Date(row.original.endDate), "d MMM yyyy")}
      </span>
    ),
  },
  {
    accessorKey: "leaveType",
    header: "Leave type",
    cell: ({ row }) => <span>{row.original.leaveType || "—"}</span>,
  },
  {
    accessorKey: "createdBy",
    header: "Added by",
    cell: ({ row }) => (
      <span className="text-ink-3">
        {row.original.createdBy
          ? roleLabels[row.original.createdBy] || row.original.createdBy
          : "—"}
      </span>
    ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[
          { label: "Edit", icon: PencilIcon, host: <ReservedDaysModal isEditing initialData={row.original} /> },
          { label: "Delete", icon: TrashIcon, destructive: true, host: <DeleteIconDialog itemId={row.original.id} type="reserved-days" /> },
        ]}
      />
    ),
  },
];
