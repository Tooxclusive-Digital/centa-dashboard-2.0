"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { EmployeeMultiSelect } from "@/shared/ui/employee-multi-select";
import { Form } from "@/shared/ui/form";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";

import { FEEDBACK_REFETCH } from "../api";

const MAX = 3;

/** Asks up to three colleagues for feedback on a task of yours. */
export function AskFeedbackDialog({
  task,
  onClose,
}: {
  task: { id: string; title: string } | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={Boolean(task)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">{task ? <AskFeedbackForm task={task} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function AskFeedbackForm({ task, onClose }: { task: { id: string; title: string }; onClose: () => void }) {
  const form = useForm<{ responderIds: string[] }>({ defaultValues: { responderIds: [] } });
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const ask = useCreateMutation({
    endpoint: "/api/feedback/requests",
    successMessage: "Request sent",
    refetchKey: FEEDBACK_REFETCH,
  });

  const submit = form.handleSubmit(async ({ responderIds }) => {
    setError(null);
    if (!responderIds.length) return setError("Choose who to ask.");
    if (responderIds.length > MAX) return setError(`Ask up to ${MAX} people at a time.`);
    setSaving(true);
    const saved = await ask(
      { goalId: task.id, responderIds, message: message.trim() || undefined },
      (text) => setError(text),
    );
    setSaving(false);
    if (saved) onClose();
  });

  return (
    <Form {...form}>
      <DialogHeader>
        <DialogTitle>Ask for feedback</DialogTitle>
        <DialogDescription>On “{task.title}”. They’ll get a notification and can answer from the task.</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4 pt-2">
        <EmployeeMultiSelect name="responderIds" label="Who to ask" description={`Up to ${MAX} people.`} placeholder="Add colleagues" />
        <div className="flex flex-col gap-2">
          <Label htmlFor="ask-message">Message</Label>
          <Textarea
            id="ask-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={500}
            className="h-24 resize-none"
            placeholder="Optional: what you’d like their view on"
          />
        </div>
        {error ? <p className="text-sm text-danger-ink">{error}</p> : null}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={submit} disabled={saving}>
          Send request
        </Button>
      </DialogFooter>
    </Form>
  );
}
