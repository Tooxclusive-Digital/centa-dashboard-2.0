"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { ClientGuard } from "@/lib/guard/ClientGuard";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { Taxes } from "@/types/taxes.type";

import TaxesPage from "./TaxesPage";

export default function TaxCompliance() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const {
    data: taxes,
    isPending,
    refetch,
  } = useQuery<Taxes[]>({
    queryKey: ["taxes"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axios.get("/api/tax");
      return res.data.data;
    },
  });

  return (
    <ClientGuard need={["dashboard.login", "payroll.run.calculate"]} onMissing="/dashboard">
      {isPending ? (
        <Skeleton className="h-[420px] rounded-[20px]" />
      ) : !taxes ? (
        <LoadError message="Remittances didn’t load." onRetry={() => refetch()} />
      ) : (
        <TaxesPage taxes={taxes} />
      )}
    </ClientGuard>
  );
}
