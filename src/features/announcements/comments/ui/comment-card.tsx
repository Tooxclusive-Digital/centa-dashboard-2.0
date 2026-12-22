"use client";

import { format } from "date-fns";
import { useState } from "react";

import type { SafetyPerson } from "@/features/chat/safety";
import { BlockDialog, ReportDialog, type ReportTarget } from "@/features/chat/ui/report-dialog";
import { useModeratesFeed } from "@/features/feed/api";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";
import { Avatars } from "@/shared/ui/avatars";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { focusRing } from "@/shared/ui/focus-ring";
import { cn } from "@/lib/utils";

import type { Comment } from "../../types/comments.types";
import CommentReactionButton from "./comment-reaction-button";

const quietButton = cn(
  "cursor-pointer rounded-md text-[13px] font-semibold text-ink-3 transition-colors hover:text-danger",
  focusRing,
);

/**
 * One comment. Its author, and whoever moderates the feed, can delete it;
 * everyone else can report it or block whoever wrote it.
 */
export default function CommentCard({ comment }: { comment: Comment }) {
  const moderates = useModeratesFeed();
  const canDelete = Boolean(comment.mine) || moderates;
  const author = comment.mine ? null : (comment.authorId ?? null);
  const [reporting, setReporting] = useState<ReportTarget | null>(null);
  const [blocking, setBlocking] = useState<SafetyPerson | null>(null);

  return (
    <li className="flex items-start gap-3 border-t border-line-faint py-4 first:border-t-0 first:pt-0 last:pb-0">
      <Avatars name={comment.createdBy} src={comment.avatarUrl} size="sm" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="text-sm font-semibold capitalize text-ink">{comment.createdBy}</p>
          <p className="text-[13px] text-ink-3">
            {format(new Date(comment.createdAt), "d MMM yyyy, h:mm a")}
          </p>
        </div>
        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink-2">{comment.comment}</p>
        <div className="mt-2 flex items-center gap-3">
          <CommentReactionButton commentId={comment.id} userReactions={comment.reactions || []} />
          {canDelete ? <DeleteComment id={comment.id} /> : null}
          {author ? (
            <>
              <button
                type="button"
                className={quietButton}
                onClick={() =>
                  setReporting({
                    kind: "comment",
                    id: comment.id,
                    name: comment.createdBy,
                    quote: comment.comment,
                  })
                }
              >
                Report
              </button>
              <button
                type="button"
                className={quietButton}
                aria-label={`Block ${comment.createdBy}`}
                onClick={() =>
                  setBlocking({
                    userId: author,
                    name: comment.createdBy,
                    firstName: comment.createdBy.split(" ")[0],
                  })
                }
              >
                Block
              </button>
              <ReportDialog target={reporting} onClose={() => setReporting(null)} />
              <BlockDialog person={blocking} onClose={() => setBlocking(null)} />
            </>
          ) : null}
        </div>
      </div>
    </li>
  );
}

function DeleteComment({ id }: { id: string }) {
  const remove = useDeleteMutation({
    endpoint: `/api/announcement/comment/${id}`,
    successMessage: "Comment deleted",
    refetchKey: "announcement-detail announcement",
  });

  return (
    <ConfirmDialog
      title="Delete this comment?"
      description="It goes for everyone, with its reactions."
      onConfirm={() => remove()}
      trigger={
        <button
          type="button"
          className={quietButton}
        >
          Delete
        </button>
      }
    />
  );
}
