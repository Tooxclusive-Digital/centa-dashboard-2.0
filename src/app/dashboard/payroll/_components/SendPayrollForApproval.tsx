"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { CheckCircleIcon, ClockIcon, SendIcon, XCircleIcon } from "@/shared/ui/icons";

interface ApprovalStep {
  id: string;
  sequence: number;
  role: string;
  status: "pending" | "approved" | "rejected";
}

interface ApprovalStatusResponse {
  approvalStatus: string;
  approvalSteps: ApprovalStep[];
}

const roleName = (role: string) => {
  const name = role.replace(/_/g, " ");
  return name.charAt(0).toUpperCase() + name.slice(1);
};

export function SendPayrollForApproval({
  payrollRunId,
  data,
}: {
  payrollRunId: string;
  data?: ApprovalStatusResponse;
}) {
  const storageKey = `payrollSent:${payrollRunId}`;
  const [sent, setSent] = useState(false);
  const steps = data?.approvalSteps || [];

  const sendForApproval = useUpdateMutation({
    endpoint: `/api/payroll/${payrollRunId}/send-for-approval`,
    successMessage: "Payroll sent for approval",
    refetchKey: "payroll payslip",
    onSuccess: () => {
      setSent(true);
      window.localStorage.setItem(storageKey, "true");
    },
  });

  useEffect(() => {
    setSent(window.localStorage.getItem(storageKey) === "true");
  }, [storageKey]);

  const autoApproved = steps.length === 1 && steps[0].status === "approved" && !sent;

  const description = sent
    ? "Waiting for approval. This page moves on as soon as it’s approved."
    : autoApproved
      ? "No approval workflow is set up, so this payroll is approved automatically."
      : steps.length > 0
        ? `This payroll needs approval from ${steps.length} ${steps.length === 1 ? "role" : "roles"}.`
        : "No approval workflow is set up.";

  return (
    <DashboardCard
      title={sent ? "Sent for approval" : autoApproved ? "Auto-approved" : "Send for approval"}
      description={description}
      className="max-w-[640px]"
      action={
        sent || autoApproved ? undefined : (
          <Button size="sm" onClick={() => sendForApproval({ status: "submitted" })}>
            <SendIcon />
            Send for approval
          </Button>
        )
      }
    >
      {steps.length > 0 ? (
        <ol className="flex flex-col gap-3.5">
          {steps.map((step) => {
            const Icon =
              step.status === "approved"
                ? CheckCircleIcon
                : step.status === "rejected"
                  ? XCircleIcon
                  : ClockIcon;
            return (
              <li key={step.id} className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full [&_svg]:size-[18px]",
                    step.status === "approved" && "bg-success-soft text-success-ink",
                    step.status === "rejected" && "bg-danger-soft text-danger-ink",
                    step.status === "pending" && "bg-warning-soft text-warning-ink",
                  )}
                >
                  <Icon />
                </span>
                <span className="flex-1 text-sm font-semibold text-ink">{roleName(step.role)}</span>
                <span className="text-[13px] capitalize text-ink-3">{step.status}</span>
              </li>
            );
          })}
        </ol>
      ) : null}
    </DashboardCard>
  );
}
