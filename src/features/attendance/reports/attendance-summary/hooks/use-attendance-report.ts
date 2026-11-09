"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

import { attendanceReportResponseSchema } from "../schema/attendance-report.schema";
import type { AttendanceReportResponse } from "../types/attendance-report.types";

export function useAttendanceReport() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const now = new Date();
  const currentYear = now.getFullYear();

  const years = Array.from({ length: 5 }, (_, i) => String(currentYear - i));
  const months = Array.from({ length: 12 }, (_, i) =>
    String(i + 1).padStart(2, "0"),
  );

  const [year, setYear] = useState(String(currentYear));
  const [month, setMonth] = useState(String(now.getMonth() + 1).padStart(2, "0"));
  const yearMonth = `${year}-${month}`;

  const query = useQuery<AttendanceReportResponse>({
    queryKey: ["attendance-combined", yearMonth],
    enabled: !!session?.backendTokens?.accessToken,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await axios.get(
        `/api/attendance-report/attendance/combined?yearMonth=${yearMonth}`,
      );
      return attendanceReportResponseSchema.parse(res.data.data);
    },
  });

  return {
    year,
    month,
    years,
    months,
    setYear,
    setMonth,
    yearMonth,
    data: query.data,
    isPending: query.isPending,
    isPlaceholderData: query.isPlaceholderData,
    refetch: query.refetch,
    token: session?.backendTokens?.accessToken,
  };
}
