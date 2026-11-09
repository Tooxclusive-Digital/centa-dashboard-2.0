"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import type { User } from "@/types/user.type";

import UsersAndRoles from "./UsersAndRoles";

export default function Roles() {
  const { data, isPending, refetch } = useReport<User[]>(["users"], "/api/auth/company-users");

  if (isPending) return <Skeleton className="h-[420px] rounded-[20px]" />;
  if (!data) return <LoadError message="Your team didn’t load." onRetry={() => refetch()} />;
  return <UsersAndRoles users={data} />;
}
