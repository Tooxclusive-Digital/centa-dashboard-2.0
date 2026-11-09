"use client";

import { useState } from "react";

import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { CheckIcon, CloseIcon } from "@/shared/ui/icons";
import { Textarea } from "@/shared/ui/textarea";

type ApprovableTask = { id: string; status: string | null };

/**
 * Approve or reject a task someone added for themselves. The server allows
 * HR and anyone above the owner in the reporting line. Row actions open these
 * by clicking the first (approve) or second (reject) button.
 */
export default function GoalApprovalActions({
  goal,
  onDone,
  refetchKey = "goals",
}: {
  goal: ApprovableTask;
  onDone?: () => void;
  refetchKey?: string;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const approveTask = useUpdateMutation<void>({
    endpoint: `/api/performance-goals/${goal.id}/approve`,
    successMessage: "Task approved",
    refetchKey,
    onSuccess: () => onDone?.(),
  });

  const rejectTask = useUpdateMutation<{ reason: string }>({
    endpoint: `/api/performance-goals/${goal.id}/reject`,
    successMessage: "Task rejected",
    refetchKey,
    onSuccess: () => {
      setReason("");
      onDone?.();
    },
  });

  if (goal.status !== "pending_approval") return null;

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button disabled={busy}>
            <CheckIcon />
            Approve
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve this task?</AlertDialogTitle>
            <AlertDialogDescription>It becomes active, and they can start adding progress.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => run(() => approveTask())} disabled={busy}>
              Approve
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" disabled={busy}>
            <CloseIcon />
            Reject
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject this task?</AlertDialogTitle>
            <AlertDialogDescription>
              Say why, so they know what to change. The reason is added to the task’s comments.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            aria-label="Reason"
            placeholder="Reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            disabled={busy}
            rows={3}
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => run(() => rejectTask({ reason: reason.trim() }))}
              disabled={busy || !reason.trim()}
            >
              Reject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
