"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

import type { AttendanceSettings } from "../types/attendance-settings.type";

export function useAttendanceSettingsQuery() {
  const { data: session } = useSession();
  const axiosAuth = useAxiosAuth();

  return useQuery<AttendanceSettings>({
    queryKey: ["attendance-settings-options"],
    enabled: !!session?.backendTokens?.accessToken,
    // The form starts from this data, so it must never open on an old copy.
    gcTime: 0,
    queryFn: async () => {
      const res = await axiosAuth.get("/api/attendance-settings/options");
      return res.data.data as AttendanceSettings;
    },
  });
}
