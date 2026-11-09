"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

import type { ShiftEvent } from "../types/shift-event.type";

export function useShiftEventsQuery(args: { startStr: string; endStr: string }) {
  const { startStr, endStr } = args;
  const { data: session } = useSession();
  const axiosAuth = useAxiosAuth();

  return useQuery<Record<string, ShiftEvent[]>>({
    queryKey: ["employee-shifts", startStr],
    enabled: !!session?.backendTokens?.accessToken,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await axiosAuth.get(
        `/api/employee-shifts/events/calendar?start=${startStr}&end=${endStr}`,
      );
      return res.data.data ?? {};
    },
  });
}
