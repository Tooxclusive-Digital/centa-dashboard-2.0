"use client";

import { useState } from "react";
import { Smile } from "lucide-react";

import { cn } from "@/lib/utils";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

import { reactionMap, reactionOptions } from "../lib/reactions";

export default function ReactionButton({
  announcementId,
  reactionCounts,
  userHasReacted,
}: {
  announcementId: string;
  reactionCounts: { reactionType: string; count: string }[];
  userHasReacted: boolean;
}) {
  const totalReactions = reactionCounts.reduce((sum, item) => sum + Number(item.count), 0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const createReaction = useCreateMutation({
    endpoint: `/api/announcement/${announcementId}/reaction`,
    successMessage: "",
    refetchKey: "announcement-detail announcement",
    onSuccess: () => {
      setLoading(false);
      setOpen(false);
    },
    onError: () => setLoading(false),
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={loading}
          className={cn(
            "flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors disabled:opacity-60",
            userHasReacted ? "bg-primary-soft text-primary" : "text-ink-2 hover:bg-surface hover:text-ink",
          )}
        >
          {totalReactions === 0 ? (
            <>
              <Smile className="size-[18px]" />
              React
            </>
          ) : (
            <>
              <span className="flex gap-0.5">
                {reactionCounts.map((item) => (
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
            onClick={() => {
              setLoading(true);
              createReaction({ reactionType: reaction.type });
            }}
            className="flex size-10 items-center justify-center rounded-lg text-2xl transition-colors hover:bg-surface"
          >
            {reaction.label}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
