"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { EyeIcon, TrashIcon } from "@/shared/ui/icons";
import { useState } from "react";
import { Button } from "@/shared/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { Trash, PlusCircle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogTitle,
  AlertDialogDescription,
} from "@/shared/ui/alert-dialog";
import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import BonusModal from "./_components/BonusModal";
import { Bonus } from "@/types/bonus.type";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";
import { formatCurrency } from "@/shared/utils/formatCurrency";

const BonusSettings = () => {
  const [isBonusOpen, setIsBonusOpen] = useState(false);
  const { data: bonus, isPending, refetch } = useReport<Bonus[]>(["bonus"], "/api/bonuses");

  const Alert = ({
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
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost">{icon}</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete this bonus?
            </AlertDialogTitle>
            <AlertDialogDescription>
              It won’t be paid in the next pay run.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-white hover:bg-danger-ink"
              onClick={() => deleteBonus()}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  };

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
      <div>
        <div className="overflow-hidden rounded-2xl border border-line-soft bg-white">
          <Table className="text-md">
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Employee name</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bonus.length > 0 ? (
                bonus.map((bonus: Bonus) => (
                  <TableRow key={bonus.id}>
                    <TableCell className="capitalize">{bonus.bonus_type.replace(/_/g, " ")}</TableCell>
                    <TableCell className="py-4">
                      {bonus.first_name} {bonus.last_name}
                    </TableCell>
                    <TableCell className="font-medium tabular-nums text-ink">
                      {formatCurrency(bonus.amount)}
                    </TableCell>
                    <TableCell>
                      <RowActions
                        actions={[
                          {
                            label: "View employee",
                            icon: EyeIcon,
                            href: `/dashboard/employees/${bonus.employee_id}`,
                          },
                          {
                            label: "Delete",
                            icon: TrashIcon,
                            destructive: true,
                            host: <Alert icon={<Trash className="text-danger" />} type="bonus" id={bonus.id} />,
                          },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                /* Show empty state row */
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="py-6 text-center text-ink-3"
                  >
                    No bonuses added yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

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
