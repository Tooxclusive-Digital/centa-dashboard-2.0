"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { isAxiosError } from "@/lib/axios";

import useAxiosAuth from "./useAxiosAuth";

/**
 * The next pay date as yyyy-MM-dd, or "" when there's no schedule or the
 * person can't see payroll. Other failures stay errors, so they aren't
 * cached as "no pay date".
 */
export function useNextPayDate(options?: { staleTime?: number }) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  return useQuery<string>({
    queryKey: ["nextPayDate"],
    enabled: Boolean(session?.backendTokens?.accessToken),
    staleTime: options?.staleTime ?? 5 * 60 * 1000,
    queryFn: async () => {
      try {
        const res = await axios.get("/api/pay-schedules/next-pay-date");
        const raw: unknown = res.data?.data;
        // Anything but a date string means there's no next pay date.
        return typeof raw === "string" ? raw.slice(0, 10) : "";
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 403) return "";
        throw error;
      }
    },
  });
}
