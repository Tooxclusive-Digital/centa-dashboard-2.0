"use client";

import { useState } from "react";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { CheckIcon, PencilIcon } from "@/shared/ui/icons";
import { Textarea } from "@/shared/ui/textarea";

import { REVIEW_REFETCH_KEYS } from "./types";

/** HR's decision on a conclusion waiting for approval. */
export function HrReviewActions({ assessmentId }: { assessmentId: string }) {
  const [requesting, setRequesting] = useState(false);
  const [approving, setApproving] = useState(false);
  const [note, setNote] = useState("");

  const requestChanges = useCreateMutation<{ note: string }>({
    endpoint: `/api/assessments/${assessmentId}/conclusion/request-changes`,
    successMessage: "Changes requested",
    refetchKey: REVIEW_REFETCH_KEYS,
  });

  const approve = useCreateMutation<void>({
    endpoint: `/api/assessments/${assessmentId}/conclusion/approve`,
    successMessage: "Conclusion approved",
    refetchKey: REVIEW_REFETCH_KEYS,
  });

  return (
    <>
      <Button variant="outline" onClick={() => setRequesting(true)}>
        <PencilIcon />
        Request changes
      </Button>
      <Button onClick={() => setApproving(true)}>
        <CheckIcon />
        Approve
      </Button>

      <AlertDialog open={requesting} onOpenChange={setRequesting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Request changes</AlertDialogTitle>
            <AlertDialogDescription>
              Tell the line manager what needs to be updated.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            aria-label="Note to the line manager"
            placeholder="Write your note…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="h-28 resize-none"
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={!note.trim()}
              onClick={() =>
                requestChanges({ note: note.trim() }, undefined, () => setNote(""))
              }
            >
              Send
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={approving} onOpenChange={setApproving}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve this conclusion?</AlertDialogTitle>
            <AlertDialogDescription>
              This approves and locks the conclusion. It can’t be edited afterwards.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => approve()}>Approve</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
