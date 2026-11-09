"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

/** Loads one report. A failed request stays an error, so the page can offer Retry. */
export function useReport<T>(queryKey: readonly unknown[], path: string) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  return useQuery<T>({
    queryKey,
    queryFn: async () => (await axios.get(path)).data.data as T,
    enabled: Boolean(session?.backendTokens?.accessToken),
  });
}
