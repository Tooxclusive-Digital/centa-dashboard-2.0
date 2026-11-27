"use client";

import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { RowActions } from "@/shared/ui/row-actions";
import { EyeIcon, TrashIcon } from "@/shared/ui/icons";
import { useState } from "react";
import { Button } from "@/shared/ui/button";
import type { ColumnDef } from "@tanstack/react-table";
import { format, isValid, parseISO } from "date-fns";
import { DataTable } from "@/shared/ui/data-table";
import { Trash, PlusCircle } from "lucide-react";
import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import BonusModal from "./_components/BonusModal";
import { Bonus } from "@/types/bonus.type";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";
import { formatCurrency } from "@/shared/utils/formatCurrency";

const DeleteBonusDialog = ({
  icon,
  type,
  id,
}: {
  icon: React.ReactNode;
  type: string;
  id: string;
}) => {
  const deleteBonus = useDeleteMutation({
    endpoint: `/api/bonuses/${id}`,
    successMessage: "Bonus deleted",
    refetchKey: "bonus",
  });

  return (
    <ConfirmDialog
      title="Delete this bonus?"
      description="It won’t be paid in the next pay run."
      confirmLabel="Delete"
      onConfirm={() => deleteBonus()}
      trigger={
        <Button variant="ghost">{icon}</Button>
      }
    />
  );
};

/** "2026-11" or "2026-11-30" as "November 2026". */
const payMonth = (value: string | null | undefined) => {
  const d = value ? parseISO(value.length === 7 ? `${value}-01` : value) : null;
  return d && isValid(d) ? format(d, "MMMM yyyy") : "–";
};

const bonusColumns: ColumnDef<Bonus>[] = [
  {
    accessorKey: "payroll_month",
    header: "Pay month",
    cell: ({ row }) => payMonth(row.original.payroll_month),
  },
  {
    accessorKey: "bonus_type",
    header: "Type",
    cell: ({ row }) => <span className="capitalize">{row.original.bonus_type.replace(/_/g, " ")}</span>,
  },
  {
    id: "employee",
    accessorFn: (b) => `${b.first_name} ${b.last_name}`,
    header: "Employee name",
  },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ row }) => (
      <span className="font-medium tabular-nums text-ink">{formatCurrency(row.original.amount)}</span>
    ),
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
            href: `/dashboard/employees/${row.original.employee_id}`,
          },
          {
            label: "Delete",
            icon: TrashIcon,
            destructive: true,
            host: <DeleteBonusDialog icon={<Trash className="text-danger" />} type="bonus" id={row.original.id} />,
          },
        ]}
      />
    ),
  },
];

const BonusSettings = () => {
  const [isBonusOpen, setIsBonusOpen] = useState(false);
  const { data: bonus, isPending, refetch } = useReport<Bonus[]>(["bonus"], "/api/bonuses");

  if (isPending) return <Skeleton className="h-[280px] rounded-2xl" />;
  if (!bonus) return <LoadError message="Bonuses didn’t load." onRetry={() => refetch()} />;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">Bonuses</h2>
        <Button onClick={() => setIsBonusOpen(true)}>
          <PlusCircle size={16} /> Add bonus
        </Button>
      </div>
      <DataTable columns={bonusColumns} data={bonus} filterPlaceholder="Search bonuses" />

      {isBonusOpen && (
        <BonusModal
          isOpen={isBonusOpen}
          onClose={() => setIsBonusOpen(false)}
        />
      )}
    </section>
  );
};

export default BonusSettings;
