"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

export type LeaveEntitlementSettingsResponse = {
  defaultAnnualEntitlement: number;
  allowCarryover: boolean;
  carryoverLimit: number;
  allowNegativeBalance: boolean;
  /** Days of notice a leave request needs. */
  minNoticeDays: number;
  /** The most days one request can cover. */
  maxConsecutiveDays: number;
};

const EMPTY: LeaveEntitlementSettingsResponse = {
  defaultAnnualEntitlement: 0,
  allowCarryover: false,
  carryoverLimit: 0,
  allowNegativeBalance: false,
  minNoticeDays: 3,
  maxConsecutiveDays: 30,
};

export function useLeaveEntitlementSettings() {
  const { data: session } = useSession();
  const axiosInstance = useAxiosAuth();
  const token = session?.backendTokens?.accessToken;

  const query = useQuery({
    queryKey: ["leave-entitlement-settings"],
    enabled: Boolean(token),
    queryFn: async (): Promise<LeaveEntitlementSettingsResponse> => {
      const res = await axiosInstance.get("/api/leave-settings/entitlement");
      return res.data?.data ?? EMPTY;
    },
  });

  const updateSetting = async (
    key: string,
    value: string | number | boolean,
  ) => {
    await axiosInstance.patch("/api/leave-settings/update-leave-setting", {
      key,
      value,
    });
  };

  return { ...query, updateSetting };
}
