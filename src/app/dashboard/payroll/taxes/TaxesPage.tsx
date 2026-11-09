"use client";

import React, { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import { DetailRow } from "@/app/dashboard/performance/_components/detail-row";
import { useToast } from "@/shared/hooks/use-toast";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import { FilterPills } from "@/shared/ui/filter-pills";
import GenericSheet from "@/shared/ui/generic-sheet";
import {
  ArrowDownIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  EyeIcon,
  WalletIcon,
} from "@/shared/ui/icons";
import PageHeader from "@/shared/ui/page-header";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatTile } from "@/shared/ui/stat-tile";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { Taxes } from "@/types/taxes.type";

const statusOf = (tax: Taxes) => tax.status as StatusBadgeProps["status"];

const TaxesPage = ({ taxes }: { taxes: Taxes[] }) => {
  const [filter, setFilter] = useState<"pending" | "completed">("pending");
  const { toast } = useToast();
  const [selectedTax, setSelectedTax] = useState<Taxes | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSheetOpen, setSheetOpen] = useState(false);
  const axiosInstance = useAxiosAuth();

  const getFirstAndLastDates = (month: string) => {
    const date = new Date(month);
    const nextMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    const firstDate = new Date(
      nextMonth.getFullYear(),
      nextMonth.getMonth(),
      1,
    );
    const lastDate = new Date(
      nextMonth.getFullYear(),
      nextMonth.getMonth(),
      10,
    );
    const options: Intl.DateTimeFormatOptions = {
      day: "2-digit",
      month: "short",
      year: "numeric",
    };
    return `${firstDate.toLocaleDateString(
      "en-GB",
      options,
    )} - ${lastDate.toLocaleDateString("en-GB", options)}`;
  };

  const downloadTaxExcel = async (id: string, type: string) => {
    setIsLoading(true);
    try {
      const res = await axiosInstance.get(
        `/api/tax/tax-filings-download/${id}`,
        {
          responseType: "blob",
        },
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${type}-tax.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading file:", error);
      toast({
        title: "Could not download the tax filing",
        description: "Please try again, or contact support if it persists.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setSheetOpen(false);
    }
  };

  const downloadVoluntaryExcel = async (type: string, month: string) => {
    setIsLoading(true);
    try {
      const res = await axiosInstance.get(
        `/api/tax/voluntary-download?type=${type}&month=${month}`,
        {
          responseType: "blob",
        },
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `tax-${type}-${month}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading file:", error);
      toast({
        title: "Could not download the tax filing",
        description: "Please try again, or contact support if it persists.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setSheetOpen(false);
    }
  };

  const updateTax = useUpdateMutation({
    endpoint: `/api/tax/${selectedTax?.id}`,
    successMessage: "Remittance updated",
    refetchKey: "taxes",
  });

  const updateTaxStatus = async (
    id: string,
    status: "pending" | "completed",
  ) => {
    await updateTax({ status });
    setSheetOpen(false);
  };

  const pending = taxes.filter((tax) => tax.status !== "completed");
  const completed = taxes.filter((tax) => tax.status === "completed");
  const visible = filter === "pending" ? pending : completed;

  const openDetails = (tax: Taxes) => {
    setSelectedTax(tax);
    setSheetOpen(true);
  };

  const columns: ColumnDef<Taxes>[] = [
    {
      accessorKey: "tax_type",
      header: ({ column }) => <SortHeader column={column} label="Remittance" />,
      cell: ({ row }) => <span className="font-semibold text-ink">{row.original.tax_type}</span>,
    },
    {
      accessorKey: "total_deductions",
      header: "Amount",
      cell: ({ row }) => formatCurrency(Number(row.original.total_deductions)),
    },
    {
      accessorKey: "month",
      header: "Deposit period",
      cell: ({ row }) => getFirstAndLastDates(row.original.month),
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
            { label: "View details", icon: EyeIcon, onSelect: () => openDetails(row.original) },
          ]}
        />
      ),
    },
  ];

  const download = () => {
    if (!selectedTax) return;
    if (selectedTax.tax_type === "Union Dues" || selectedTax.tax_type === "Cooperative Society") {
      downloadVoluntaryExcel(selectedTax.tax_type, selectedTax.month);
    } else {
      downloadTaxExcel(selectedTax.id, selectedTax.tax_type);
    }
  };

  return (
    <>
      <PageHeader
        title="Remittances"
        description="PAYE, pension and other payments due to the authorities."
      />

      <section
        aria-label="Remittance totals"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5"
      >
        <StatTile
          icon={<WalletIcon />}
          label="To remit"
          value={formatCurrency(
            pending.reduce((sum, tax) => sum + Number(tax.total_deductions), 0),
          )}
        />
        <StatTile icon={<ClockIcon />} label="Pending" value={pending.length} />
        <StatTile icon={<CheckCircleIcon />} label="Completed" value={completed.length} />
      </section>

      <div className="-mt-5">
        <DataTable
          columns={columns}
          data={visible}
          filterKey="tax_type"
          filterPlaceholder="Search remittances"
          toolbarLeft={
            <FilterPills
              value={filter}
              onChange={setFilter}
              label="Filter by status"
              options={[
                { value: "pending", label: "Pending", count: pending.length },
                { value: "completed", label: "Completed", count: completed.length },
              ]}
            />
          }
        />
      </div>

      {selectedTax ? (
        <GenericSheet
          trigger={<></>}
          title={selectedTax.tax_type}
          description={getFirstAndLastDates(selectedTax.month)}
          position="right"
          open={isSheetOpen}
          onOpenChange={setSheetOpen}
          footer={
            <div className="flex justify-end gap-2.5">
              {selectedTax.status === "completed" ? null : (
                <Button
                  variant="outline"
                  onClick={() => updateTaxStatus(selectedTax.id, "completed")}
                >
                  <CheckIcon />
                  Mark as paid
                </Button>
              )}
              <Button isLoading={isLoading} onClick={download}>
                <ArrowDownIcon />
                Download
              </Button>
            </div>
          }
        >
          <dl className="mt-6 flex flex-col">
            <DetailRow label="Status">
              <StatusBadge status={statusOf(selectedTax)} />
            </DetailRow>
            <DetailRow label="Amount due">
              {formatCurrency(Number(selectedTax.total_deductions))}
            </DetailRow>
            <DetailRow label="Deposit period">{getFirstAndLastDates(selectedTax.month)}</DetailRow>
          </dl>
        </GenericSheet>
      ) : null}
    </>
  );
};

export default TaxesPage;
