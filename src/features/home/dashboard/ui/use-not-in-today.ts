"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { isAxiosError } from "@/lib/axios";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

import type { NotInToday } from "../model/types";

/**
 * Who isn't in today, for the dashboard home. HR sees everyone, a manager
 * their team. Hidden for anyone without attendance access.
 */
export function useNotInToday() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const permissions = (session?.permissions ?? []) as string[];
  const canSee = !!session?.backendTokens?.accessToken && permissions.includes("attendance.read");

  const query = useQuery<NotInToday | null>({
    queryKey: ["not-in-today"],
    enabled: canSee,
    queryFn: async () => {
      try {
        return (await axios.get("/api/attendance-report/not-in-today")).data.data;
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 403) return null;
        throw error;
      }
    },
    // People become absent as start times pass, so look again now and then.
    staleTime: 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });

  return {
    show: canSee && query.data !== null,
    data: query.data ?? undefined,
    loading: canSee && query.isPending,
    failed: query.isError,
  };
}
