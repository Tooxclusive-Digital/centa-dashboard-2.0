"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import type { BlockedDay } from "@/types/blockedDays.type";

import { BlockedDaysColumns } from "./BlockedDaysColumns";
import { BlockedDaysModal } from "./BlockedDaysModal";

export default function BlockedDaysPage() {
  const { data, isPending, refetch } = useReport<BlockedDay[]>(["blocked-days"], "/api/blocked-days");

  return (
    <>
      <PageHeader title="Blocked days" description="Dates when nobody can take leave.">
        <BlockedDaysModal />
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[320px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Blocked days didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="-mt-5">
          <DataTable columns={BlockedDaysColumns} data={data} />
        </div>
      )}
    </>
  );
}
