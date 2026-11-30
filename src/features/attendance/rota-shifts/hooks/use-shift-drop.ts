"use client";

import { format } from "date-fns";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { extractErrorMessage } from "@/shared/utils/errorHandler";
import type { ShiftEvent } from "../types/shift-event.type";

export function useShiftDrop() {
  const axiosAuth = useAxiosAuth();
  const queryClient = useQueryClient();

  const handleDrop = async (shift: ShiftEvent, newDate: Date) => {
    const newISO = format(newDate, "yyyy-MM-dd");
    if (newISO === shift.date) return;

    try {
      const res = await axiosAuth.patch(`/api/employee-shifts/${shift.id}`, {
        shiftDate: newISO,
        shiftId: shift.shiftId,
      });

      if (res.status === 200) {
        toast.success("Shift updated", { description: "The shift has been successfully updated." });
        queryClient.invalidateQueries({ queryKey: ["employee-shifts"] });
      }
    } catch (error) {
      toast.error("Shift not moved", { description: extractErrorMessage(error) });
    }
  };

  return { handleDrop };
}
