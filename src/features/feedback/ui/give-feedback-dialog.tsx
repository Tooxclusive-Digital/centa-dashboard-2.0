"use client";

import { useState } from "react";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { FilterPills } from "@/shared/ui/filter-pills";
import { Label } from "@/shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";

import { FEEDBACK_REFETCH, KIND_LABELS, useAllowAnonymous, type FeedbackKind } from "../api";

type Share = "person_managers" | "private";

export type GiveFeedbackTarget = {
  /** Who it's for; left out when answering a request, which says. */
  recipientId?: string;
  recipientName: string;
  goalId?: string | null;
  goalTitle?: string | null;
  requestId?: string;
};

/**
 * Quick feedback to a colleague, about a task or in general, or an answer
 * to their request for it. Mounted on each open, so it starts empty.
 */
export function GiveFeedbackDialog({
  target,
  onClose,
}: {
  target: GiveFeedbackTarget | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">{target ? <GiveFeedbackForm target={target} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function GiveFeedbackForm({ target, onClose }: { target: GiveFeedbackTarget; onClose: () => void }) {
  const allowAnonymous = useAllowAnonymous();
  const [kind, setKind] = useState<FeedbackKind>("praise");
  const [body, setBody] = useState("");
  const [share, setShare] = useState<Share>("person_managers");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const first = target.recipientName.split(" ")[0] || "them";

  const send = useCreateMutation({
    endpoint: "/api/feedback/quick",
    successMessage: `Feedback sent to ${first}`,
    refetchKey: FEEDBACK_REFETCH,
  });

  const submit = async () => {
    setError(null);
    if (!body.trim()) return setError("Write your feedback first.");
    setSaving(true);
    const saved = await send(
      {
        ...(target.requestId ? { requestId: target.requestId } : { recipientId: target.recipientId }),
        ...(target.goalId ? { goalId: target.goalId } : {}),
        body: body.trim(),
        kind,
        shareScope: share,
        isAnonymous: allowAnonymous && anonymous,
      },
      (message) => setError(message),
    );
    setSaving(false);
    if (saved) onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Feedback for {target.recipientName}</DialogTitle>
        {target.goalTitle ? <DialogDescription>On “{target.goalTitle}”</DialogDescription> : null}
      </DialogHeader>
      <div className="flex flex-col gap-4 pt-2">
        <FilterPills<FeedbackKind>
          value={kind}
          onChange={setKind}
          label="Kind of feedback"
          options={[
            { value: "praise", label: KIND_LABELS.praise },
            { value: "improve", label: KIND_LABELS.improve },
          ]}
        />
        <div className="flex flex-col gap-2">
          <Label htmlFor="feedback-body">Your feedback</Label>
          <Textarea
            id="feedback-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={2000}
            className="h-32 resize-none"
            placeholder={kind === "praise" ? "What went well, and why it mattered" : "What to try differently next time"}
            autoFocus
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="feedback-share">Who sees it</Label>
          <Select value={share} onValueChange={(value) => setShare(value as Share)}>
            <SelectTrigger id="feedback-share">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="person_managers">{first} and their manager</SelectItem>
              <SelectItem value="private">Only {first}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {allowAnonymous ? (
          <div className="flex items-center justify-between gap-4 rounded-xl border border-line-soft px-4 py-3">
            <div>
              <Label htmlFor="feedback-anonymous">Send anonymously</Label>
              <p className="text-[13px] text-ink-3">Your name won’t be shown with it.</p>
            </div>
            <Switch id="feedback-anonymous" checked={anonymous} onCheckedChange={setAnonymous} />
          </div>
        ) : null}
        {error ? <p className="text-sm text-danger-ink">{error}</p> : null}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={submit} disabled={saving}>
          Send feedback
        </Button>
      </DialogFooter>
    </>
  );
}
