"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

import type { DailyAttendance } from "../types/daily-attendance.type";

export function useDailyAttendanceQuery() {
  const { data: session } = useSession();
  const axiosAuth = useAxiosAuth();

  return useQuery<DailyAttendance>({
    queryKey: ["attendance"],
    queryFn: async () => {
      const res = await axiosAuth.get("/api/clock-in-out/daily-dashboard-stats");
      return res.data.data as DailyAttendance;
    },
    enabled: !!session?.backendTokens?.accessToken,
  });
}
