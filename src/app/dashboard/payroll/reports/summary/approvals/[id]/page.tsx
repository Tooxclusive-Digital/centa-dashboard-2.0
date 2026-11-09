"use client";

import { use } from "react";

import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import type { PayRunDetails } from "@/types/payRunDetails";

import Approval from "./Approval";

export default function ApprovalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isPending, refetch } = useReport<PayRunDetails>(["payRun", id], `/api/payroll/${id}`);

  if (isPending) return <Skeleton className="h-[480px] rounded-2xl" />;
  if (!data) return <LoadError message="This pay run didn’t load." onRetry={() => refetch()} />;
  return <Approval payslip={data} />;
}
