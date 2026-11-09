"use client";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";

export function useUpdateAttendanceSetting() {
  const axiosAuth = useAxiosAuth();
  const { toast } = useToast();

  /** Resolves true when saved, so a failed change can be put back. */
  const updateAttendanceSetting = async (
    key: string,
    value: string | number | boolean,
  ) => {
    try {
      await axiosAuth.patch("/api/attendance-settings/update", { key, value });
      toast({ title: "Setting saved", variant: "success" });
      return true;
    } catch {
      toast({ title: "That didn’t save. Try again.", variant: "destructive" });
      return false;
    }
  };

  return { updateAttendanceSetting };
}
