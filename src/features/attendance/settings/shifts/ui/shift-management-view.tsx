"use client";

import { useState } from "react";

import BulkUploadModal from "@/shared/ui/bulk-upload-modal";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { UploadIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { useShiftsQuery } from "../hooks/use-shifts-query";
import { ShiftColumns } from "./shift-columns";
import { ShiftModal } from "./shift-modal";

export function ShiftManagementView() {
  const [isOpen, setIsOpen] = useState(false);
  const { data, isPending, refetch } = useShiftsQuery();

  return (
    <>
      <PageHeader
        title="Shift management"
        description="Set up the shifts you roster people onto."
      >
        <Button variant="outline" onClick={() => setIsOpen(true)}>
          <UploadIcon />
          Bulk import
        </Button>
        <ShiftModal />
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[420px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Your shifts didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="-mt-5">
          <DataTable
            columns={ShiftColumns}
            data={data}
            filterKey="name"
            filterPlaceholder="Search shifts"
          />
        </div>
      )}

      <BulkUploadModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Bulk upload shifts"
        endpoint="/api/shifts/bulk"
        refetchKey="shifts"
        successMessage="Shifts added"
        exampleDownloadHref="https://res.cloudinary.com/dw1ltt9iz/raw/upload/v1757585674/shifts_cfjvkq.xlsx"
        exampleDownloadLabel=""
      />
    </>
  );
}
