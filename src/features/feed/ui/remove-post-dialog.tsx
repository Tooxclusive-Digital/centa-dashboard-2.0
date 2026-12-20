"use client";

import type { FeedKind } from "@/features/announcements/types/announcements.types";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";

import { FEED_REFETCH } from "../api";

const COPY: Record<FeedKind, { title: string; description: string; done: string }> = {
  announcement: {
    title: "Delete this announcement?",
    description: "It goes from the feed for everyone, with its comments and reactions.",
    done: "Announcement deleted",
  },
  shoutout: {
    title: "Remove this shoutout?",
    description: "It goes from the feed and from their feedback, with its comments and reactions.",
    done: "Shoutout removed",
  },
  birthday: {
    title: "Remove this post?",
    description: "It goes from the feed for everyone, with its comments and reactions.",
    done: "Post removed",
  },
  anniversary: {
    title: "Remove this post?",
    description: "It goes from the feed for everyone, with its comments and reactions.",
    done: "Post removed",
  },
  welcome: {
    title: "Remove this post?",
    description: "It goes from the feed for everyone, with its comments and reactions.",
    done: "Post removed",
  },
};

/**
 * Removes a post, after asking. The person who gave a shoutout removes it
 * through the shoutout route; everything else needs announcement rights.
 */
export function RemovePostDialog({
  id,
  kind,
  trigger,
  onRemoved,
}: {
  id: string;
  kind: FeedKind;
  /** What opens it; a row menu opens it without one. */
  trigger?: React.ReactNode;
  onRemoved?: () => void;
}) {
  const copy = COPY[kind];
  const remove = useDeleteMutation({
    endpoint: kind === "shoutout" ? `/api/feed/shoutouts/${id}` : `/api/announcement/${id}`,
    successMessage: copy.done,
    refetchKey: FEED_REFETCH,
    onSuccess: onRemoved,
  });

  return (
    <ConfirmDialog
      title={copy.title}
      description={copy.description}
      confirmLabel={kind === "announcement" ? "Delete" : "Remove"}
      onConfirm={() => remove()}
      trigger={
        trigger ?? (
          <Button variant="outline" size="sm">
            Remove
          </Button>
        )
      }
    />
  );
}
