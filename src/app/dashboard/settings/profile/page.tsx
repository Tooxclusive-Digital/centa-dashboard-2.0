"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import type { User } from "@/types/user.type";

import UserProfile from "./UserProfile";

export default function UserProfilePage() {
  const { data, isPending, refetch } = useReport<User>(["user", "profile"], "/api/auth/profile");

  if (isPending) return <Skeleton className="h-[420px] max-w-[840px] rounded-[20px]" />;
  if (!data) return <LoadError message="Your profile didn’t load." onRetry={() => refetch()} />;
  return <UserProfile user={data} />;
}
