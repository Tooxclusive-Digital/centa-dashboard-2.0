"use client";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { toast } from "sonner";

export function useUpdateAttendanceSetting() {
  const axiosAuth = useAxiosAuth();

  /** Resolves true when saved, so a failed change can be put back. */
  const updateAttendanceSetting = async (
    key: string,
    value: string | number | boolean,
  ) => {
    try {
      await axiosAuth.patch("/api/attendance-settings/update", { key, value });
      toast.success("Setting saved");
      return true;
    } catch {
      toast.error("That didn’t save. Try again.");
      return false;
    }
  };

  return { updateAttendanceSetting };
}
