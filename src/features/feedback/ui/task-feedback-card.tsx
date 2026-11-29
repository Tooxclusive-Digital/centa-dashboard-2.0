"use client";

import { useState } from "react";
import { format } from "date-fns";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { MessageIcon, PlusIcon } from "@/shared/ui/icons";
import { StatusBadge } from "@/shared/ui/status-badge";

import { FEEDBACK_REFETCH, KIND_LABELS, useTaskFeedback, type FeedbackRequest, type TaskFeedbackItem } from "../api";
import { AskFeedbackDialog } from "./ask-feedback-dialog";
import { GiveFeedbackDialog, type GiveFeedbackTarget } from "./give-feedback-dialog";

type Task = {
  id: string;
  title: string;
  status: string | null;
  employeeId: string;
  employee: string;
  /** Set for a team task. */
  team?: unknown;
};

/** Someone asked this user for feedback on the task: answer or decline. */
export function RequestRow({
  request,
  onGive,
  showTask = false,
}: {
  request: FeedbackRequest;
  onGive: (target: GiveFeedbackTarget) => void;
  showTask?: boolean;
}) {
  const [declining, setDeclining] = useState(false);
  const decline = useCreateMutation({
    endpoint: `/api/feedback/requests/${request.id}/decline`,
    successMessage: "Request declined",
    refetchKey: FEEDBACK_REFETCH,
  });
  const first = request.subjectName.split(" ")[0];

  return (
    <li className="flex flex-col gap-3 rounded-xl bg-primary-soft/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm text-ink">
          <span className="font-semibold">{request.subjectName}</span> asked for your feedback
          {showTask && request.goalTitle ? ` on “${request.goalTitle}”` : ""}.
        </p>
        {request.message ? <p className="mt-1 break-words text-[13px] text-ink-2">“{request.message}”</p> : null}
      </div>
      <div className="flex shrink-0 gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={declining}
          onClick={async () => {
            setDeclining(true);
            await decline({});
            setDeclining(false);
          }}
        >
          Decline
        </Button>
        <Button
          size="sm"
          onClick={() =>
            onGive({
              requestId: request.id,
              recipientName: request.subjectName,
              goalId: request.goalId,
              goalTitle: request.goalTitle,
            })
          }
        >
          Give {first} feedback
        </Button>
      </div>
    </li>
  );
}

function FeedbackItem({ item, showRecipient }: { item: TaskFeedbackItem; showRecipient: boolean }) {
  return (
    <li className="flex flex-col gap-2 border-t border-line-faint py-4 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-ink">
          {item.mine ? "You" : (item.senderName ?? "Someone, anonymously")}
        </span>
        {showRecipient ? <span className="text-sm text-ink-3">to {item.recipientName}</span> : null}
        {item.kind ? (
          <StatusBadge status={item.kind === "praise" ? "completed" : "pending"} label={KIND_LABELS[item.kind]} />
        ) : null}
        <time dateTime={item.createdAt} className="ml-auto text-[13px] text-ink-3">
          {format(new Date(item.createdAt), "d MMM yyyy")}
        </time>
      </div>
      <p className="whitespace-pre-line break-words text-[15px] leading-relaxed text-ink-2">{item.body}</p>
    </li>
  );
}

const STATUS_WORDS: Record<FeedbackRequest["status"], string> = {
  pending: "waiting",
  given: "answered",
  declined: "declined",
};

/**
 * Feedback on a task: what's been given that this user may read, a way to
 * give it, and for the owner, a way to ask colleagues for it.
 */
export function TaskFeedbackCard({ task }: { task: Task }) {
  const { data: session } = useSession();
  const { data } = useTaskFeedback(task.id);
  const [giving, setGiving] = useState<GiveFeedbackTarget | null>(null);
  const [asking, setAsking] = useState(false);

  const isOwner = Boolean(session?.employeeId) && task.employeeId === session?.employeeId;
  const started = !["draft", "pending_approval", "archived"].includes(task.status ?? "");
  const feedback = data?.feedback ?? [];
  const requests = data?.requestsForMe ?? [];
  const asked = data?.myRequests ?? [];

  const action = !started ? null : isOwner ? (
    <Button variant="outline" size="sm" onClick={() => setAsking(true)}>
      <MessageIcon />
      Ask for feedback
    </Button>
  ) : (
    <Button
      variant="outline"
      size="sm"
      onClick={() =>
        setGiving({ recipientId: task.employeeId, recipientName: task.employee, goalId: task.id, goalTitle: task.title })
      }
    >
      <PlusIcon />
      Give feedback
    </Button>
  );

  return (
    <DashboardCard title="Feedback" action={action}>
      <div className="flex flex-col gap-4">
        {requests.length ? (
          <ul className="flex flex-col gap-2">
            {requests.map((request) => (
              <RequestRow key={request.id} request={request} onGive={setGiving} />
            ))}
          </ul>
        ) : null}

        {feedback.length ? (
          <ol className="flex flex-col">
            {feedback.map((item) => (
              <FeedbackItem key={item.id} item={item} showRecipient={Boolean(task.team)} />
            ))}
          </ol>
        ) : (
          <EmptyNote>
            {isOwner
              ? "No feedback on this task yet. Ask up to three colleagues for theirs."
              : "No feedback on this task yet."}
          </EmptyNote>
        )}

        {isOwner && asked.length ? (
          <p className={cn("text-[13px] text-ink-3")}>
            You asked{" "}
            {asked.map((request, index) => (
              <span key={request.id}>
                {index ? (index === asked.length - 1 ? " and " : ", ") : ""}
                {request.responderName} ({STATUS_WORDS[request.status]})
              </span>
            ))}
            .
          </p>
        ) : null}
      </div>

      <GiveFeedbackDialog target={giving} onClose={() => setGiving(null)} />
      <AskFeedbackDialog task={asking ? { id: task.id, title: task.title } : null} onClose={() => setAsking(false)} />
    </DashboardCard>
  );
}
