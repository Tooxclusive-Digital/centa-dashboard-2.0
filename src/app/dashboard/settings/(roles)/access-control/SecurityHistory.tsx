"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import type { AuditLog } from "@/types/audit.type";

import { AuditTable } from "@/app/dashboard/settings/audit-logs/_components/audit.table";

export default function SecurityHistoryPage() {
  const { data, isPending, refetch } = useReport<AuditLog[]>(["audit", "authentication"], "/api/audit/authentication-logs");

  if (isPending) return <Skeleton className="mt-5 h-[320px] rounded-2xl" />;
  if (!data) {
    return (
      <div className="mt-5">
        <LoadError message="Security history didn’t load." onRetry={() => refetch()} />
      </div>
    );
  }
  return <AuditTable data={data} />;
}
