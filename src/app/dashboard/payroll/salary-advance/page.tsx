"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { ClientGuard } from "@/lib/guard/ClientGuard";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { Loan } from "@/types/loans.type";

import LoansPage from "./_components/LoansPage";

export default function SalaryAdvance() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const {
    data: loans,
    isPending,
    refetch,
  } = useQuery<Loan[]>({
    queryKey: ["loans"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axios.get("/api/salary-advance");
      return res.data.data;
    },
  });

  return (
    <ClientGuard need={["dashboard.login", "payroll.run.calculate"]} onMissing="/dashboard">
      {isPending ? (
        <Skeleton className="h-[420px] rounded-[20px]" />
      ) : !loans ? (
        <LoadError message="Salary advances didn’t load." onRetry={() => refetch()} />
      ) : (
        <LoansPage loans={loans} />
      )}
    </ClientGuard>
  );
}
