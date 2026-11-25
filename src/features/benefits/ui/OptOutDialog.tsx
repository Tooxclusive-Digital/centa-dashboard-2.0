"use client";

import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import React from "react";
import { Button } from "@/shared/ui/button";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";

interface OptOutDialogProps {
  benefitPlanId: string;
  employeeId: string;
  planName: string;
}

export default function OptOutDialog({
  benefitPlanId,
  employeeId,
  planName,
}: OptOutDialogProps) {

  const optOutMutation = useUpdateMutation({
    endpoint: `/api/benefit-plan/enrollments/${employeeId}`,
    successMessage: "Successfully opted out",
    refetchKey: "benefit-enrollments",
  });

  const handleOptOut = () => optOutMutation({ benefitPlanId });

  return (
    <ConfirmDialog
      title="Opt out of this plan?"
      description={
        <>
          You’ll leave <strong>{planName}</strong>. This can’t be undone.
          <span className="mt-2 block text-sm text-ink-3">
            Opt out at least <strong>a week before the end of the month</strong> for it to apply to that
            month’s payroll.
          </span>
        </>
      }
      confirmLabel="Opt out"
      onConfirm={handleOptOut}
      trigger={
        <Button variant="destructive" className="h-8 w-1/5 text-xs">
          Opt out
        </Button>
      }
    />
  );
}
