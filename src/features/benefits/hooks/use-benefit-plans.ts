"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

export function useBenefitPlans() {
  const axiosAuth = useAxiosAuth();
  const { data: session } = useSession();

  const query = useQuery({
    queryKey: ["benefits"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axiosAuth.get("/api/benefit-plan");
      return res.data.data;
    },
  });

  return {
    plans: query.data ?? [],
    isLoadingBenefits: query.isLoading,
    isErrorBenefits: !!query.error,
    errorBenefits: query.error,
    refetchBenefits: query.refetch,
  };
}
