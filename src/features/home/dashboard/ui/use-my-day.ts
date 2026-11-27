"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import type { EssSummary } from "@/features/home/ess/ui/types";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

/**
 * Your own day for the dashboard home: your leave, what's coming up and
 * your to-dos. Only for accounts with the portal and an employee record.
 */
export function useMyDay() {
  const { data: session, status } = useSession();
  const axios = useAxiosAuth();
  const permissions = (session?.permissions ?? []) as string[];
  const employeeId = session?.employeeId ?? null;
  const show = status === "authenticated" && !!employeeId && permissions.includes("ess.login");

  const query = useQuery<EssSummary>({
    // Shared with the portal home, so opening either fills both.
    queryKey: ["dashboard", employeeId],
    enabled: show,
    queryFn: async () => (await axios.get(`/api/company/employee-summary/${employeeId}`)).data.data,
  });

  return {
    show,
    canClock: show && permissions.includes("attendance.clockin"),
    summary: query.data,
    loading: show && query.isPending,
  };
}
