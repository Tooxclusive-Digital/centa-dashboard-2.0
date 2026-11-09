"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import type { ShiftDashboardData } from "@/types/shift.type";

export function useShiftDashboardMonth() {
  const { data: session } = useSession();
  const axiosInstance = useAxiosAuth();

  const now = new Date();
  const years = Array.from({ length: 5 }, (_, i) => String(now.getFullYear() - i));
  const months = Array.from({ length: 12 }, (_, i) =>
    String(i + 1).padStart(2, "0"),
  );

  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(String(now.getMonth() + 1).padStart(2, "0"));
  const [locationId, setLocationId] = useState("");
  const [departmentId, setDepartmentId] = useState("");

  const params = new URLSearchParams({ yearMonth: `${year}-${month}` });
  if (locationId) params.set("locationId", locationId);
  if (departmentId) params.set("departmentId", departmentId);
  const queryString = params.toString();

  const token = session?.backendTokens?.accessToken;

  const query = useQuery<ShiftDashboardData>({
    queryKey: ["shift-summary", queryString],
    enabled: !!token,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await axiosInstance.get(
        `/api/attendance-report/shift-summary?${queryString}`,
      );
      return res.data.data;
    },
  });

  return {
    token,
    years,
    months,
    year,
    month,
    setYear,
    setMonth,
    locationId,
    departmentId,
    setLocationId,
    setDepartmentId,
    queryString,
    data: query.data,
    isPending: query.isPending,
    isPlaceholderData: query.isPlaceholderData,
    refetch: query.refetch,
  };
}
