"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { EyeIcon, TrashIcon } from "@/shared/ui/icons";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { EmployeeDeduction } from "@/types/deduction.type";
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
import { useState } from "react";
import { Trash } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import DeductionModal from "./_components/DeductionModal";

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

  const Alert = ({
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
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost">{icon}</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete this deduction?
            </AlertDialogTitle>
            <AlertDialogDescription>
              It will no longer apply from the next pay run.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger text-white hover:bg-danger-ink"
              onClick={() => deleteDeduction()}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  };
  if (isPending) return <Skeleton className="h-[280px] rounded-2xl" />;
  if (!customDeductions)
    return <LoadError message="Deductions didn’t load." onRetry={() => refetch()} />;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">Deductions</h2>
        <Button onClick={() => setIsOpen(true)}>Add deduction</Button>
      </div>

      <div>
        <div className="overflow-hidden rounded-2xl border border-line-soft bg-white">
          <Table className="text-md">
            <TableHeader>
              <TableRow>
                <TableHead>Employee name</TableHead>
                <TableHead>Deduction name</TableHead>
                <TableHead>Rate type</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Start date</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customDeductions.length > 0 ? (
                customDeductions.map((deduction: EmployeeDeduction) => (
                  <TableRow key={deduction.id}>
                    <TableCell>{deduction.employeeName}</TableCell>
                    <TableCell className="py-4">
                      {deduction.deductionTypeName}
                    </TableCell>
                    <TableCell className="py-4 capitalize">{deduction.rateType}</TableCell>
                    <TableCell className="font-medium tabular-nums text-ink">
                      {deduction.rateType === "percentage"
                        ? `${Number(deduction.rateValue)}%`
                        : formatCurrency(Number(deduction.rateValue))}
                    </TableCell>
                    <TableCell className="py-4">
                      {new Date(deduction.startDate).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <RowActions
                        actions={[
                          {
                            label: "View employee",
                            icon: EyeIcon,
                            href: `/dashboard/employees/${deduction.employeeId}`,
                          },
                          {
                            label: "Delete",
                            icon: TrashIcon,
                            destructive: true,
                            host: <Alert icon={<Trash className="text-danger" />} type="deduction" id={deduction.id} />,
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
                    colSpan={6}
                    className="py-6 text-center text-ink-3"
                  >
                    No deductions added yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      <DeductionModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </section>
  );
};

export default DeductionSettings;
