"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import type { Company } from "@/types/company.type";

import OrganizationForm from "./OrganizationPage";

export default function Organization() {
  const { data, isPending, refetch } = useReport<Company>(["company"], "/api/company");

  if (isPending) return <Skeleton className="h-[520px] max-w-[840px] rounded-[20px]" />;
  if (!data) return <LoadError message="Company details didn’t load." onRetry={() => refetch()} />;
  return <OrganizationForm company={data} />;
}
