"use client";

import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";

export function useLeaveReviewActions(id?: string) {
  const approve = useUpdateMutation({
    endpoint: `/api/leave-approval/approve/${id}`,
    successMessage: "Leave request approved",
    refetchKey: "leave-data leave-request leave-balance",
  });

  const reject = useUpdateMutation({
    endpoint: `/api/leave-approval/reject/${id}`,
    successMessage: "Leave request rejected",
    refetchKey: "leave-data leave-request leave-balance",
  });

  return { approve, reject };
}
