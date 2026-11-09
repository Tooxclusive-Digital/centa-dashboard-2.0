"use client";

import { useState } from "react";
import { LuImport } from "react-icons/lu";

import { useReport } from "@/features/reports/hooks/use-report";
import BulkUploadModal from "@/shared/ui/bulk-upload-modal";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import type { Holiday } from "@/types/holiday.type";

import { HolidayColumns } from "./HolidayColumns";
import { HolidayModal } from "./HolidayModal";

export default function HolidaySettings() {
  const [importing, setImporting] = useState(false);
  const { data, isPending, refetch } = useReport<Holiday[]>(["holidays"], "/api/holidays/custom-holidays");

  return (
    <>
      <PageHeader title="Holidays" description="Public holidays and company days off.">
        <Button variant="outline" onClick={() => setImporting(true)}>
          <LuImport />
          Import
        </Button>
        <HolidayModal />
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[320px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Holidays didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="-mt-5">
          <DataTable columns={HolidayColumns} data={data} />
        </div>
      )}

      <BulkUploadModal
        isOpen={importing}
        onClose={() => setImporting(false)}
        title="Import holidays"
        endpoint="/api/holidays/bulk"
        refetchKey="holidays"
        successMessage="Holidays added"
        exampleDownloadHref="https://res.cloudinary.com/dw1ltt9iz/raw/upload/v1757585680/holidays_psoo25.csv"
        exampleDownloadLabel=""
      />
    </>
  );
}
