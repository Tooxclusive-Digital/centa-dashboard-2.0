"use client";

import { cn } from "@/lib/utils";
import type { Announcement, FeedKind } from "@/features/announcements/types/announcements.types";
import { Avatars } from "@/shared/ui/avatars";

import { KIND_LABELS, kindOf } from "../api";

const KIND_TONE: Record<FeedKind, string> = {
  announcement: "bg-primary-soft text-primary",
  shoutout: "bg-coral-soft text-coral-ink",
  birthday: "bg-coral-soft text-coral-ink",
  anniversary: "bg-primary-soft text-primary",
  welcome: "bg-primary-soft text-primary",
};

/** News shows its category; everything else says what it is. */
export function KindBadge({ post, className }: { post: Pick<Announcement, "kind" | "category">; className?: string }) {
  const kind = kindOf(post);
  const label = kind === "announcement" ? (post.category ?? KIND_LABELS.announcement) : KIND_LABELS[kind];
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold",
        KIND_TONE[kind],
        className,
      )}
    >
      {label}
    </span>
  );
}

/** The company value a shoutout names. */
export function ValueChip({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-full border border-line-soft bg-white px-2.5 py-0.5 text-[12.5px] font-semibold text-ink-2",
        className,
      )}
    >
      <span aria-hidden="true">🏅</span>
      {name}
    </span>
  );
}

/** Who a celebration or shoutout is about: photo, name, role and team. */
export function SubjectLine({
  subject,
  className,
}: {
  subject: NonNullable<Announcement["subject"]>;
  className?: string;
}) {
  const detail = [subject.jobTitle, subject.department].filter(Boolean).join(" · ");
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <Avatars name={subject.name} src={subject.avatarUrl} size="sm" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold capitalize text-ink">{subject.name}</p>
        {detail ? <p className="truncate text-[12.5px] text-ink-3">{detail}</p> : null}
      </div>
    </div>
  );
}
