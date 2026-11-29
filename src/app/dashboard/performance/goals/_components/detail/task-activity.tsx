"use client";

import * as React from "react";
import { useState } from "react";
import Image from "next/image";
import { format } from "date-fns";

import { cn } from "@/lib/utils";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import { focusRing } from "@/shared/ui/focus-ring";
import {
  ExternalLinkIcon,
  MessageIcon,
  PaperclipIcon,
  PencilIcon,
  TargetIcon,
  TrashIcon,
} from "@/shared/ui/icons";
import { Label } from "@/shared/ui/label";
import { RowActions } from "@/shared/ui/row-actions";
import { Textarea } from "@/shared/ui/textarea";

import { formatKpiValue, type KpiUnit } from "@/features/kpis/kpi";

import { AttachmentModal } from "../AttachmentModal";
import type {
  TaskAttachment,
  TaskComment,
  TaskDetail,
  TaskUpdate,
} from "./types";

const BUBBLE =
  "whitespace-pre-line break-words rounded-xl bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink";

const isImage = (url: string) => /\.(jpg|jpeg|png|gif|webp)$/i.test(url);

function Entry({
  icon,
  actor,
  verb,
  createdAt,
  isLast,
  menu,
  children,
}: {
  icon: React.ReactNode;
  actor: string;
  verb: string;
  createdAt: string;
  isLast: boolean;
  menu?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <li className="relative flex gap-3.5">
      {isLast ? null : (
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-[17px] top-10 w-px bg-line-soft"
        />
      )}
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary [&_svg]:size-[18px]">
        {icon}
      </span>
      <div className={cn("flex min-w-0 flex-1 flex-col gap-2", !isLast && "pb-6")}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm text-ink-2">
              <span className="font-semibold text-ink">{actor}</span> {verb}
            </p>
            <time dateTime={createdAt} className="text-[13px] text-ink-3">
              {format(new Date(createdAt), "d MMM yyyy, h:mm a")}
            </time>
          </div>
          {menu}
        </div>
        {children}
      </div>
    </li>
  );
}

function UpdateEntry({ item, isLast, unit }: { item: TaskUpdate; isLast: boolean; unit?: KpiUnit }) {
  const figure = unit && item.value != null ? formatKpiValue(unit, Number(item.value)) : null;
  return (
    <Entry
      icon={<TargetIcon />}
      actor={item.createdByName}
      verb={figure ? `logged ${figure} (${item.progress}%)` : `set progress to ${item.progress}%`}
      createdAt={item.createdAt}
      isLast={isLast}
    >
      {item.note ? <p className={BUBBLE}>{item.note}</p> : null}
    </Entry>
  );
}

function CommentEntry({ item, isLast }: { item: TaskComment; isLast: boolean }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(item.comment);
  const [saving, setSaving] = useState(false);

  const saveComment = useUpdateMutation<{ comment: string }>({
    endpoint: `/api/performance-goals/comments/${item.id}`,
    successMessage: "Comment updated",
    refetchKey: "goal",
    onSuccess: () => setEditing(false),
  });

  const save = async () => {
    setSaving(true);
    await saveComment({ comment: text.trim() });
    setSaving(false);
  };

  return (
    <Entry
      icon={<MessageIcon />}
      actor={item.createdByName}
      verb={item.isPrivate ? "commented privately" : "commented"}
      createdAt={item.createdAt}
      isLast={isLast}
      menu={
        <RowActions
          label="Comment actions"
          actions={[
            {
              label: "Edit comment",
              icon: PencilIcon,
              onSelect: () => {
                setText(item.comment);
                setEditing(true);
              },
            },
            {
              label: "Delete comment",
              icon: TrashIcon,
              destructive: true,
              host: <DeleteIconDialog itemId={item.id} type="goal-comment" />,
            },
          ]}
        />
      }
    >
      {editing ? (
        <div className="flex flex-col gap-2.5">
          <Textarea
            aria-label="Edit comment"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="h-24 resize-none"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={save} disabled={!text.trim() || saving}>
              Save
            </Button>
          </div>
        </div>
      ) : (
        <p className={BUBBLE}>{item.comment}</p>
      )}
    </Entry>
  );
}

function AttachmentEntry({
  item,
  goalId,
  isLast,
}: {
  item: TaskAttachment;
  goalId: string;
  isLast: boolean;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <Entry
      icon={<PaperclipIcon />}
      actor={item.uploadedByName}
      verb="added a file"
      createdAt={item.createdAt}
      isLast={isLast}
      menu={
        <RowActions
          label="File actions"
          actions={[
            { label: "Open file", icon: ExternalLinkIcon, href: item.fileUrl, external: true },
            { label: "Edit file", icon: PencilIcon, onSelect: () => setEditing(true) },
            {
              label: "Delete file",
              icon: TrashIcon,
              destructive: true,
              host: <DeleteIconDialog itemId={item.id} type="attachment" />,
            },
          ]}
        />
      }
    >
      {item.comment ? <p className={BUBBLE}>{item.comment}</p> : null}
      {isImage(item.fileUrl) ? (
        <a
          href={item.fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${item.fileName}`}
          className={cn("self-start rounded-xl", focusRing)}
        >
          <Image
            src={item.fileUrl}
            alt=""
            width={480}
            height={320}
            className="h-auto max-h-64 w-auto max-w-full rounded-xl border border-line-soft"
          />
        </a>
      ) : (
        <a
          href={item.fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "inline-flex max-w-full items-center gap-2 self-start rounded-xl border border-line-soft bg-white px-3 py-2 text-sm font-semibold text-ink no-underline transition-colors hover:border-primary hover:text-primary",
            focusRing,
          )}
        >
          <PaperclipIcon className="size-4" />
          <span className="truncate">{item.fileName}</span>
        </a>
      )}
      <AttachmentModal
        isOpen={editing}
        onClose={() => setEditing(false)}
        goalId={goalId}
        id={item.id}
      />
    </Entry>
  );
}

function CommentComposer({
  goalId,
  status,
}: {
  goalId: string;
  status: string | null;
}) {
  const [comment, setComment] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [posting, setPosting] = useState(false);

  const addComment = useCreateMutation<{ comment: string; isPrivate: boolean }>({
    endpoint: `/api/performance-goals/${goalId}/comments`,
    successMessage: "Comment added",
    refetchKey: "goal",
  });

  if (status === "draft" || status === "archived") {
    return (
      <p className="rounded-xl bg-surface px-3.5 py-3 text-sm text-ink-2">
        {status === "draft"
          ? "Comments open once this task has started."
          : "This task is archived, so comments are closed."}
      </p>
    );
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = comment.trim();
    if (!text) return;
    setPosting(true);
    await addComment({ comment: text, isPrivate }, undefined, () => {
      setComment("");
      setIsPrivate(false);
    });
    setPosting(false);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Textarea
        aria-label="Write a comment"
        placeholder="Write a comment…"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        className="h-24 resize-none"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Checkbox
            id="task-comment-private"
            checked={isPrivate}
            onCheckedChange={(value) => setIsPrivate(value === true)}
          />
          <Label htmlFor="task-comment-private" className="cursor-pointer text-sm text-ink-2">
            Private (managers only)
          </Label>
        </div>
        <Button type="submit" size="sm" disabled={!comment.trim() || posting}>
          Post comment
        </Button>
      </div>
    </form>
  );
}

type TimelineItem =
  | { kind: "update"; id: string; createdAt: string; data: TaskUpdate }
  | { kind: "comment"; id: string; createdAt: string; data: TaskComment }
  | { kind: "attachment"; id: string; createdAt: string; data: TaskAttachment };

function buildTimeline(task: TaskDetail): TimelineItem[] {
  const items: TimelineItem[] = [
    ...(task.updates ?? []).map((data) => ({
      kind: "update" as const,
      id: data.id,
      createdAt: data.createdAt,
      data,
    })),
    ...(task.comments ?? []).map((data) => ({
      kind: "comment" as const,
      id: data.id,
      createdAt: data.createdAt,
      data,
    })),
    ...(task.attachments ?? []).map((data) => ({
      kind: "attachment" as const,
      id: data.id,
      createdAt: data.createdAt,
      data,
    })),
  ];
  return items.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function TaskActivity({ task }: { task: TaskDetail }) {
  const timeline = buildTimeline(task);

  return (
    <DashboardCard title="Activity" description="Updates, comments and files, newest first">
      <CommentComposer goalId={task.id} status={task.status} />

      {timeline.length > 0 ? (
        <ol className="flex flex-col border-t border-line-faint pt-5">
          {timeline.map((item, index) => {
            const isLast = index === timeline.length - 1;
            if (item.kind === "update") {
              return <UpdateEntry key={item.id} item={item.data} isLast={isLast} unit={task.kpi?.unit} />;
            }
            if (item.kind === "comment") {
              return <CommentEntry key={item.id} item={item.data} isLast={isLast} />;
            }
            return (
              <AttachmentEntry
                key={item.id}
                item={item.data}
                goalId={task.id}
                isLast={isLast}
              />
            );
          })}
        </ol>
      ) : (
        <EmptyNote>No activity on this task yet.</EmptyNote>
      )}
    </DashboardCard>
  );
}
