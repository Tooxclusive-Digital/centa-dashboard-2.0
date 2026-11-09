"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

type CompanyElements = {
  roles?: { id: string; name: string }[];
  departments?: { id: string; name: string }[];
  locations?: { id: string; name: string }[];
};

export function useCompanyElements() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const fetchCompanyElements = async (): Promise<CompanyElements> => {
    const res = await axios.get("/api/company/company-elements");
    return res.data.data ?? {};
  };

  return useQuery({
    queryKey: ["company-elements"],
    queryFn: fetchCompanyElements,
    enabled: Boolean(session?.backendTokens?.accessToken),
  });
}
