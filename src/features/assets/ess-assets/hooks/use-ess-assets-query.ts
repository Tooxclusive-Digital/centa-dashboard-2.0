"use client";

import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "@/lib/axios";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import type { Asset } from "@/features/assets/core/types/asset.type";

export function useEssAssetsQuery() {
  const { data: session } = useSession();
  const axiosAuth = useAxiosAuth();
  // An admin's user id is their login's, not their staff record's.
  const employeeId = session?.employeeId ?? session?.user.id;

  return useQuery<Asset[]>({
    queryKey: ["assets", employeeId],
    enabled: !!employeeId,
    queryFn: async () => {
      try {
        const res = await axiosAuth.get(`/api/assets/employee/${employeeId}`);
        return res.data.data as Asset[];
      } catch (err) {
        if (isAxiosError(err))
          console.error("Asset fetch failed:", err.response?.data);
        else console.error("Unexpected error:", err);
        return [];
      }
    },
  });
}
