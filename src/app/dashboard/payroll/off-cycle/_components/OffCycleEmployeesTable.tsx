"use client";

import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { OffCycleType } from "./PayrollOffCyclePicker";
import { Button } from "@/shared/ui/button";
import { Trash2 } from "lucide-react";
import { EyeIcon, TrashIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";
import { useEffect } from "react";

function DeleteOffCycleAlert({
  id,
  setOffCycleEmployees,
}: {
  id: string;
  setOffCycleEmployees: React.Dispatch<React.SetStateAction<OffCycleType[]>>;
}) {
  const deleteOffCycle = useDeleteMutation({
    endpoint: `/api/off-cycle/${id}`,
    successMessage: "Off cycle deleted successfully",
    refetchKey: "off-cycle",
    onSuccess: () => {
      const stored = localStorage.getItem("offCycleEmployees");
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          const updated = parsed.filter(
            (entry: { id: string }) => entry.id !== id,
          );
          if (updated.length > 0) {
            localStorage.setItem(
              "offCycleEmployees",
              JSON.stringify(updated),
            );
          } else {
            localStorage.removeItem("offCycleEmployees");
          }
          setOffCycleEmployees(updated);
        } catch {
          localStorage.removeItem("offCycleEmployees");
          setOffCycleEmployees([]);
        }
      }
    },
  });

  return (
    <ConfirmDialog
      title="Remove this payment?"
      description="It will be taken out of this off-cycle run."
      confirmLabel="Delete"
      onConfirm={() => deleteOffCycle()}
      trigger={
        <Button variant="ghost" size="icon">
        <Trash2 size={16} />
        </Button>
      }
    />
  );
}

export function OffCyclePayrollTable({
  data,
  setOffCycleEmployees,
}: {
  data: OffCycleType[];
  setOffCycleEmployees: React.Dispatch<React.SetStateAction<OffCycleType[]>>;
}) {
  useEffect(() => {
    const stored = localStorage.getItem("offCycleEmployees");
    if (stored) {
      try {
        setOffCycleEmployees(JSON.parse(stored));
      } catch {
        setOffCycleEmployees([]);
      }
    }
  }, [setOffCycleEmployees]);

  return (
    <div className="overflow-hidden rounded-2xl border border-line-soft bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Amount (₦)</TableHead>
            <TableHead>Taxable</TableHead>
            <TableHead>Proratable</TableHead>
            <TableHead>Payroll date</TableHead>
            <TableHead>Notes</TableHead>
            <TableHead><span className="sr-only">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((item) => (
            <TableRow key={item.id} className="text-md capitalize">
              <TableCell className="py-5">{item.name}</TableCell>
              <TableCell>{item.type.replace(/_/g, " ")}</TableCell>
              <TableCell>
                ₦
                {Number(item.amount).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                })}
              </TableCell>
              <TableCell>{item.taxable ? "Yes" : "No"}</TableCell>
              <TableCell>{item.proratable ? "Yes" : "No"}</TableCell>
              <TableCell>
                {new Date(item.payrollDate).toLocaleDateString()}
              </TableCell>
              <TableCell>{item.notes || "-"}</TableCell>
              <TableCell>
                <RowActions
                  actions={[
                    {
                      label: "View employee",
                      icon: EyeIcon,
                      href: `/dashboard/employees/${item.employeeId}`,
                    },
                    {
                      label: "Delete",
                      icon: TrashIcon,
                      destructive: true,
                      host: (
                        <DeleteOffCycleAlert
                          id={item.id}
                          setOffCycleEmployees={setOffCycleEmployees}
                        />
                      ),
                    },
                  ]}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
