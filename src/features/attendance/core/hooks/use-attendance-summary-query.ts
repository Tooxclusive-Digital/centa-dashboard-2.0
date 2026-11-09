"use client";

import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import type { AttendanceSummaryItem } from "@/features/attendance/core/types/attendance.type";

export function useAttendanceSummaryQuery(
  selectedDate: Date | undefined,
  enabled: boolean,
) {
  const axiosAuth = useAxiosAuth();
  const day = selectedDate ? format(selectedDate, "yyyy-MM-dd") : "today";

  return useQuery<AttendanceSummaryItem[]>({
    queryKey: ["attendance-summary", day],
    enabled: enabled && !!selectedDate,
    queryFn: async () => {
      const res = await axiosAuth.get(
        `/api/clock-in-out/attendance-summary?date=${day}`,
      );
      return (res.data.data?.summaryList ?? []) as AttendanceSummaryItem[];
    },
  });
}
