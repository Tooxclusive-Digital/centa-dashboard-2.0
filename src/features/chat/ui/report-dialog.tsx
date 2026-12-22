"use client";

import { useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";

import { useChatAction } from "../api";
import { type SafetyPerson, useBlocking } from "../safety";

/** What's being reported, and whose it is. `id` is a user id for a person. */
export type ReportTarget = {
  kind: "message" | "person" | "comment" | "post";
  id: string;
  name: string;
  /** The words, to show what's being sent. */
  quote?: string;
};

type Reported = { reported: boolean; reviewers?: number };

const ENDPOINT: Record<ReportTarget["kind"], (id: string) => string> = {
  message: (id) => `/api/chat/messages/${id}/report`,
  person: (id) => `/api/chat/people/${id}/report`,
  comment: (id) => `/api/announcement/comment/${id}/report`,
  post: (id) => `/api/announcement/${id}/report`,
};

const COPY: Record<ReportTarget["kind"], { title: string; explain: string }> = {
  message: {
    title: "Report this message",
    explain: "HR sees this message, who sent it and that you reported it. They don’t see the rest of the chat.",
  },
  person: {
    title: "Report",
    explain: "HR sees who you’re reporting, what you write here and that you sent it. They don’t see your chats.",
  },
  comment: {
    title: "Report this comment",
    explain: "HR sees this comment, who wrote it and that you reported it.",
  },
  post: {
    title: "Report this post",
    explain: "HR sees this post, who wrote it and that you reported it.",
  },
};

/** Says it worked, and what to do when nobody else can look at it. */
function confirmReported(reported: Reported, message: string) {
  if (reported.reviewers === 0) {
    toast.warning("Your report is saved", {
      description:
        "Nobody else at your company can review it yet, so please also speak to a director or someone you trust.",
      duration: 12_000,
    });
  } else toast.success(message);
}

/** Sends HR a message, a person, a comment or a post, and nothing else. */
export function ReportDialog({ target, onClose }: { target: ReportTarget | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-w-md">
        {target ? <ReportForm key={target.id} target={target} onClose={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ReportForm({ target, onClose }: { target: ReportTarget; onClose: () => void }) {
  const run = useChatAction();
  const id = useId();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  // A person alone says nothing about what happened, so HR needs the words.
  const needsReason = target.kind === "person";

  const submit = async () => {
    setBusy(true);
    const done = await run<Reported>(
      (api) => api.post(ENDPOINT[target.kind](target.id), { reason: reason.trim() || undefined }),
      "Not reported",
    );
    setBusy(false);
    if (!done) return;
    confirmReported(done, "Reported to HR");
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{needsReason ? `Report ${target.name}` : COPY[target.kind].title}</DialogTitle>
        <DialogDescription>{COPY[target.kind].explain}</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4 pt-2">
        {target.quote ? (
          <blockquote className="rounded-xl border border-line-soft bg-surface px-4 py-3 text-sm text-ink-2">
            <span className="mb-1 block text-[13px] font-semibold text-ink">{target.name}</span>
            <span className="line-clamp-4 whitespace-pre-wrap break-words">{target.quote}</span>
          </blockquote>
        ) : null}
        <div className="flex flex-col gap-2">
          <Label htmlFor={id}>
            {needsReason ? (
              "What happened, and when?"
            ) : (
              <>
                What’s wrong? <span className="font-normal text-ink-3">(optional)</span>
              </>
            )}
          </Label>
          <Textarea
            id={id}
            value={reason}
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
            className="h-24 resize-none"
          />
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="destructive" onClick={submit} isLoading={busy} disabled={needsReason && !reason.trim()}>
          Report
        </Button>
      </DialogFooter>
    </>
  );
}

/** Blocks someone, and tells HR as well if you want. */
export function BlockDialog({ person, onClose }: { person: SafetyPerson | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(person)} onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-w-md">
        {person ? <BlockForm key={person.userId} person={person} onClose={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function BlockForm({ person, onClose }: { person: SafetyPerson; onClose: () => void }) {
  const run = useChatAction();
  const { block } = useBlocking();
  const id = useId();
  const [tellHr, setTellHr] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const name = person.firstName || person.name;

  const submit = async () => {
    setBusy(true);
    let reported: Reported | undefined;
    if (tellHr) {
      reported = await run<Reported>(
        (api) => api.post(ENDPOINT.person(person.userId), { reason: reason.trim() }),
        "Not reported",
      );
      if (!reported) return setBusy(false);
    }
    const done = await block(person.userId);
    setBusy(false);
    if (!done) return;
    if (reported) confirmReported(reported, `${name} is blocked, and HR has been told`);
    else toast.success(`${name} is blocked`);
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Block {name}?</DialogTitle>
        <DialogDescription>
          You and {name} won’t be able to message each other directly. In groups, what {name} writes stays hidden until
          you choose to see it. Work things such as approvals and tasks still reach you both.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4 pt-2">
        <p className="text-sm text-ink-2">{name} won’t be told, and you can unblock them at any time.</p>
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor={`${id}-hr`}>Tell HR as well</Label>
          <Switch id={`${id}-hr`} checked={tellHr} onCheckedChange={setTellHr} />
        </div>
        {tellHr ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${id}-reason`}>What happened, and when?</Label>
            <Textarea
              id={`${id}-reason`}
              value={reason}
              maxLength={500}
              onChange={(event) => setReason(event.target.value)}
              className="h-24 resize-none"
            />
          </div>
        ) : null}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="destructive" onClick={submit} isLoading={busy} disabled={tellHr && !reason.trim()}>
          Block {name}
        </Button>
      </DialogFooter>
    </>
  );
}
