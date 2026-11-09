"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import type { AuditLog } from "@/types/audit.type";

import { AuditTable } from "./_components/audit.table";

export default function AuditPage() {
  const { data, isPending, refetch } = useReport<AuditLog[]>(["audit", "logs"], "/api/audit/logs");

  return (
    <>
      <PageHeader title="Audit logs" description="Who changed what, and when." />
      {isPending ? (
        <Skeleton className="h-[360px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Audit logs didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="-mt-5">
          <AuditTable data={data} />
        </div>
      )}
    </>
  );
}
