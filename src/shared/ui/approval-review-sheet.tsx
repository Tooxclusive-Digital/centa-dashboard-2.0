"use client";

import { useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";

import { useReport } from "@/features/reports/hooks/use-report";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import GenericSheet from "@/shared/ui/generic-sheet";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import { Textarea } from "@/shared/ui/textarea";

type ApprovalStep = {
  id: string;
  role: string;
  status: "pending" | "approved" | "rejected";
  fallbackRoles?: string[];
};

type Decision = "approved" | "rejected";

const roleLabel = (role?: string) => role?.replace(/_/g, " ") ?? "";

function ReviewForm({
  statusPath,
  approvePath,
  refetchKey,
  noun,
  onDone,
}: {
  statusPath: string;
  approvePath: string;
  refetchKey: string;
  noun: string;
  onDone: () => void;
}) {
  const { data: session } = useSession();
  const { data, isPending, refetch } = useReport<{ steps: ApprovalStep[] }>(
    ["approval-status", statusPath],
    statusPath,
  );
  const [action, setAction] = useState<Decision>("approved");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const decide = useUpdateMutation({
    endpoint: approvePath,
    successMessage: `${noun} ${action}`,
    refetchKey,
  });

  if (isPending) return <Skeleton className="mt-5 h-[240px] rounded-xl" />;
  if (!data) {
    return (
      <div className="mt-5">
        <LoadError message="The approval steps didn’t load." onRetry={() => refetch()} />
      </div>
    );
  }

  const steps = data.steps ?? [];
  const current = steps.find((step) => step.status === "pending");
  const role = session?.user?.role;
  const isFallback = Boolean(
    role && current && role !== current.role && current.fallbackRoles?.includes(role),
  );
  const canAct = Boolean(current && (role === current.role || isFallback));

  const submit = async () => {
    setSubmitting(true);
    const saved = await decide({ action, remarks });
    setSubmitting(false);
    if (saved) onDone();
  };

  return (
    <div className="mt-5 flex flex-col gap-5">
      {canAct ? (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="approval-decision">Decision</Label>
            <Select value={action} onValueChange={(value) => setAction(value as Decision)}>
              <SelectTrigger id="approval-decision">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="approved">Approve</SelectItem>
                <SelectItem value="rejected">Reject</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="approval-remarks">Remarks (optional)</Label>
            <Textarea
              id="approval-remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="h-24 resize-none"
            />
          </div>
          {isFallback ? (
            <p className="text-[13px] text-ink-3">You’re approving as a fallback approver.</p>
          ) : null}
          <Button onClick={submit} isLoading={submitting} disabled={submitting}>
            Save decision
          </Button>
        </>
      ) : current ? (
        <p className="rounded-xl bg-surface px-4 py-3 text-sm text-ink-2">
          Waiting on <span className="font-medium capitalize">{roleLabel(current.role)}</span>.
        </p>
      ) : null}

      {steps.length ? (
        <div>
          <p className="text-sm font-semibold text-ink">Approval trail</p>
          <ul className="mt-2">
            {steps.map((step) => (
              <li
                key={step.id}
                className="flex items-center justify-between gap-3 border-t border-[#EEF1F3] py-2.5 text-sm first:border-t-0"
              >
                <span className="capitalize text-ink-2">{roleLabel(step.role)}</span>
                <StatusBadge status={step.status as StatusBadgeProps["status"]} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** Approve or reject something that goes through an approval chain. */
export function ApprovalReviewSheet({
  title,
  noun,
  statusPath,
  approvePath,
  refetchKey,
  summary,
}: {
  title: string;
  /** Used in the toast, as in "Expense approved". */
  noun: string;
  statusPath: string;
  approvePath: string;
  refetchKey: string;
  /** What's being decided, shown above the form. */
  summary?: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <GenericSheet
      open={open}
      onOpenChange={setOpen}
      title={title}
      position="right"
      trigger={
        <Button variant="link" className="px-0 text-xs" onClick={() => setOpen(true)}>
          Review
        </Button>
      }
    >
      {summary ? <div className="mt-4">{summary}</div> : null}
      <ReviewForm
        statusPath={statusPath}
        approvePath={approvePath}
        refetchKey={refetchKey}
        noun={noun}
        onDone={() => setOpen(false)}
      />
    </GenericSheet>
  );
}
