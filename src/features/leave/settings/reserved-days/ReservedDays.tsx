"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import type { ReservedDay } from "@/types/reservedDays.type";

import { ReservedDaysColumns } from "./ReservedDaysColumns";
import { ReservedDaysModal } from "./ReservedDaysModal";

export default function ReservedDaysPage() {
  const { data, isPending, refetch } = useReport<ReservedDay[]>(["reserved-days"], "/api/reserved-days");

  return (
    <>
      <PageHeader title="Reserved days" description="Days set aside for specific employees.">
        <ReservedDaysModal />
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[320px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Reserved days didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="-mt-5">
          <DataTable columns={ReservedDaysColumns} data={data} />
        </div>
      )}
    </>
  );
}
