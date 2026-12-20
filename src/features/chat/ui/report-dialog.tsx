"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";

import { type ChatMessage, useChatAction } from "../api";

/** Sends HR a copy of this one message, and nothing else from the chat. */
export function ReportMessageDialog({
  message,
  senderName,
  onClose,
}: {
  message: ChatMessage | null;
  senderName: string;
  onClose: () => void;
}) {
  const run = useChatAction();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!message) return;
    setBusy(true);
    const done = await run(
      (api) => api.post(`/api/chat/messages/${message.id}/report`, { reason: reason.trim() || undefined }),
      "Message not reported",
    );
    setBusy(false);
    if (done) {
      toast.success("Message reported to HR");
      setReason("");
      onClose();
    }
  };

  return (
    <Dialog open={Boolean(message)} onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Report this message</DialogTitle>
          <DialogDescription>
            HR sees this message, who sent it and that you reported it. They don’t see the rest of the chat.
          </DialogDescription>
        </DialogHeader>
        {message ? (
          <div className="flex flex-col gap-4 pt-2">
            <blockquote className="rounded-xl border border-line-soft bg-surface px-4 py-3 text-sm text-ink-2">
              <span className="mb-1 block text-[13px] font-semibold text-ink">{senderName}</span>
              <span className="line-clamp-4 whitespace-pre-wrap break-words">{message.body}</span>
            </blockquote>
            <div className="flex flex-col gap-2">
              <Label htmlFor="report-reason">
                What’s wrong? <span className="font-normal text-ink-3">(optional)</span>
              </Label>
              <Textarea
                id="report-reason"
                value={reason}
                maxLength={500}
                onChange={(event) => setReason(event.target.value)}
                className="h-24 resize-none"
              />
            </div>
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={submit} isLoading={busy}>
            Report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
