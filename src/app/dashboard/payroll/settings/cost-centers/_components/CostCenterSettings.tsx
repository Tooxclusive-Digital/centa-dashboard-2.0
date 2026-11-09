"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { PencilIcon, TrashIcon } from "@/shared/ui/icons";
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
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { FaFileImport } from "react-icons/fa";
import PageHeader from "@/shared/ui/page-header";
import BulkUploadModal from "@/shared/ui/bulk-upload-modal";
import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { CostCenterModal } from "./CostCenterModal";

export interface CostCenter {
  code: string;
  name: string;
  budget: number;
  id: string;
}

const CostCenterSettings = () => {
  const [isCostCenterOpen, setIsCostCenterOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [selectedCostCenter, setSelectedCostCenter] =
    useState<CostCenter | null>(null);

  const { data, isPending, refetch } = useReport<CostCenter[]>(["cost-centers"], "/api/cost-centers");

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
      endpoint: `/api/cost-centers/${id}`,
      successMessage: "Cost center deleted",
      refetchKey: "cost-centers onboarding payroll",
    });

    return (
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost">{icon}</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete this cost center?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This cost center will be removed. This can’t be undone.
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
  if (!data) return <LoadError message="Cost centers didn’t load." onRetry={() => refetch()} />;

  return (
    <section className="flex flex-col gap-6">
      <PageHeader
        title="Cost centers"
        description="Manage your cost centers here."
      >
        <div className="flex gap-2.5">
          <Button onClick={() => setIsCostCenterOpen(true)}>
            <PlusCircle size={16} /> Add cost center
          </Button>
          <Button variant="outline" onClick={() => setIsImportOpen(true)}>
            <FaFileImport size={16} /> Import
          </Button>
        </div>
      </PageHeader>

      <div>
        <div className="overflow-hidden rounded-2xl border border-line-soft bg-white">
          <Table className="text-md">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead className="text-right">Budget</TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length > 0 ? (
                data.map((bonus: CostCenter) => (
                  <TableRow key={bonus.id}>
                    <TableCell>{bonus.name}</TableCell>
                    <TableCell className="py-4">{bonus.code}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums text-ink">
                      {formatCurrency(bonus.budget)}
                    </TableCell>
                    <TableCell>
                      <RowActions
                        actions={[
                          {
                            label: "Edit",
                            icon: PencilIcon,
                            onSelect: () => {
                              setIsCostCenterOpen(true);
                              setIsEditing(true);
                              setSelectedCostCenter(bonus);
                            },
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
                    No cost centers yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {isCostCenterOpen && (
        <CostCenterModal
          isOpen={isCostCenterOpen}
          onClose={() => setIsCostCenterOpen(false)}
          isEditing={isEditing}
          selected={selectedCostCenter}
        />
      )}

      {isImportOpen && (
        <BulkUploadModal
          isOpen={isImportOpen}
          onClose={() => setIsImportOpen(false)}
          title="Import cost centers"
          endpoint="/api/cost-centers/bulk"
          refetchKey="cost-centers"
          successMessage="Cost centers added successfully!"
          exampleDownloadHref="https://res.cloudinary.com/dw1ltt9iz/raw/upload/v1757585684/cost_centers_rtyrjk.xlsx"
          exampleDownloadLabel=""
        />
      )}
    </section>
  );
};

export default CostCenterSettings;
