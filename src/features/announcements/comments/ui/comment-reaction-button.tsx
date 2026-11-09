"use client";

import { Smile } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

import type { CommentReaction } from "../../types/comments.types";
import { useCommentReaction } from "../hooks/use-comment-reaction";

export default function CommentReactionButton({
  commentId,
  userReactions,
}: {
  commentId: string;
  userReactions: CommentReaction[];
}) {
  const { react, loading, open, setOpen, totalReactions, reactionMap, reactionOptions } =
    useCommentReaction(commentId, userReactions);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={loading}
          className="flex items-center gap-1.5 rounded-full text-[13px] text-ink-3 transition-colors hover:text-ink disabled:opacity-60"
        >
          {totalReactions === 0 ? (
            <>
              <Smile className="size-4" />
              React
            </>
          ) : (
            <>
              <span>
                {userReactions.map((item) => (
                  <span key={item.reactionType}>{reactionMap[item.reactionType]}</span>
                ))}
              </span>
              <span className="tabular-nums">{totalReactions}</span>
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-auto gap-1 p-2">
        {reactionOptions.map((reaction) => (
          <button
            key={reaction.type}
            type="button"
            aria-label={reaction.type}
            onClick={() => react(reaction.type)}
            className="flex size-9 items-center justify-center rounded-lg text-xl transition-colors hover:bg-surface"
          >
            {reaction.label}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
