"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import type { Asset } from "@/features/assets/core/types/asset.type";

export function useAssetsQuery() {
  const axiosAuth = useAxiosAuth();
  const { data: session } = useSession();

  const fetchAssets = async (): Promise<Asset[]> => {
    const res = await axiosAuth.get("/api/assets");
    return res.data.data as Asset[];
  };

  return useQuery<Asset[]>({
    queryKey: ["assets"],
    queryFn: fetchAssets,
    enabled: !!session?.backendTokens?.accessToken,
    staleTime: 1000 * 60 * 60,
  });
}
