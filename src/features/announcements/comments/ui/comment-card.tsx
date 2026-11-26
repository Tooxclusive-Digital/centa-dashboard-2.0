"use client";

import { format } from "date-fns";

import { Avatars } from "@/shared/ui/avatars";

import type { Comment } from "../../types/comments.types";
import CommentReactionButton from "./comment-reaction-button";

export default function CommentCard({ comment }: { comment: Comment }) {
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
        <div className="mt-2">
          <CommentReactionButton commentId={comment.id} userReactions={comment.reactions || []} />
        </div>
      </div>
    </li>
  );
}
