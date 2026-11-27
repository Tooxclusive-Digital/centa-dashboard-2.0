"use client";

import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { RowActions } from "@/shared/ui/row-actions";
import { EyeIcon, TrashIcon } from "@/shared/ui/icons";
import type { ColumnDef } from "@tanstack/react-table";
import { format, isValid, parseISO } from "date-fns";
import { DataTable } from "@/shared/ui/data-table";
import { EmployeeDeduction } from "@/types/deduction.type";
import { useState } from "react";
import { Trash } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import DeductionModal from "./_components/DeductionModal";

const DeleteDeductionDialog = ({
  icon,
  type,
  id,
}: {
  icon: React.ReactNode;
  type: string;
  id: string;
}) => {
  const deleteDeduction = useDeleteMutation({
    endpoint: `/api/deductions/employee-deductions/${id}`,
    successMessage: "Deduction removed",
    refetchKey: "employeeDeductions",
  });

  return (
    <ConfirmDialog
      title="Delete this deduction?"
      description="It will no longer apply from the next pay run."
      confirmLabel="Delete"
      onConfirm={() => deleteDeduction()}
      trigger={
        <Button variant="ghost">{icon}</Button>
      }
    />
  );
};

const day = (value: string | null | undefined) => {
  const d = value ? parseISO(value) : null;
  return d && isValid(d) ? format(d, "d MMM yyyy") : "–";
};

const deductionColumns: ColumnDef<EmployeeDeduction>[] = [
  { accessorKey: "employeeName", header: "Employee name" },
  { accessorKey: "deductionTypeName", header: "Deduction name" },
  {
    accessorKey: "rateType",
    header: "Rate type",
    cell: ({ row }) => <span className="capitalize">{row.original.rateType}</span>,
  },
  {
    accessorKey: "rateValue",
    header: "Amount",
    cell: ({ row }) => (
      <span className="font-medium tabular-nums text-ink">
        {row.original.rateType === "percentage"
          ? `${Number(row.original.rateValue)}%`
          : formatCurrency(Number(row.original.rateValue))}
      </span>
    ),
  },
  {
    accessorKey: "startDate",
    header: "Start date",
    cell: ({ row }) => day(row.original.startDate),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[
          {
            label: "View employee",
            icon: EyeIcon,
            href: `/dashboard/employees/${row.original.employeeId}`,
          },
          {
            label: "Delete",
            icon: TrashIcon,
            destructive: true,
            host: <DeleteDeductionDialog icon={<Trash className="text-danger" />} type="deduction" id={row.original.id} />,
          },
        ]}
      />
    ),
  },
];

const DeductionSettings = () => {
  const [isOpen, setIsOpen] = useState(false);
  const {
    data: customDeductions,
    isPending,
    refetch,
  } = useReport<EmployeeDeduction[]>(
    ["employeeDeductions"],
    "/api/deductions/company/employee-deductions",
  );

  if (isPending) return <Skeleton className="h-[280px] rounded-2xl" />;
  if (!customDeductions)
    return <LoadError message="Deductions didn’t load." onRetry={() => refetch()} />;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">Deductions</h2>
        <Button onClick={() => setIsOpen(true)}>Add deduction</Button>
      </div>

      <DataTable columns={deductionColumns} data={customDeductions} filterPlaceholder="Search deductions" />
      <DeductionModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </section>
  );
};

export default DeductionSettings;
