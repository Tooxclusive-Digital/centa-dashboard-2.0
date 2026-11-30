"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { toast } from "sonner";

export type ApprovalProration = {
  multiLevelApproval: boolean;
  approverChain: string[];
  approvalFallback: string[];
  enableProration: boolean;
  prorationMethod?: "calendar_days" | "working_days";
};

/** Workflow and Proration read the same endpoint, so they share one request. */
export function useApprovalProration() {
  return useReport<ApprovalProration>(
    ["payroll-approval-proration"],
    "/api/payroll-settings/approval-proration",
  );
}

/** Resolves true when saved. On failure it runs `undo` and tells the user. */
export function useSavePayrollSetting() {
  const axios = useAxiosAuth();

  return async (key: string, value: unknown, undo?: () => void) => {
    try {
      await axios.patch("/api/payroll-settings/update-payroll-setting", { key, value });
      toast.success("Setting saved");
      return true;
    } catch {
      undo?.();
      toast.error("That didn’t save. Try again.");
      return false;
    }
  };
}
