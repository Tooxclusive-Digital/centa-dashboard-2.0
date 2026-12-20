"use client";

import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import { isCelebration, kindOf, useModeratesFeed } from "@/features/feed/api";
import { KindBadge, SubjectLine, ValueChip } from "@/features/feed/ui/post-parts";
import { RemovePostDialog } from "@/features/feed/ui/remove-post-dialog";
import { Avatars } from "@/shared/ui/avatars";
import { focusRing } from "@/shared/ui/focus-ring";
import { MessageIcon, PencilIcon, TrashIcon } from "@/shared/ui/icons";
import { RowActions, type RowAction } from "@/shared/ui/row-actions";

import { buildTopReactionsFromCounts, reactionMap } from "../../lib/reactions";
import { formatRole } from "../../lib/role";
import { stripHtml, truncateWords } from "../../lib/text";
import type { Announcement } from "../../types/announcements.types";

/**
 * One post in the feed. HR's posts show their category and can be edited;
 * celebrations and shoutouts show who they're about, and the value a
 * shoutout names. Actions appear only for those who may use them.
 */
export default function AnnouncementCard({
  announcement,
  featured = false,
  basePath = "/dashboard/announcement",
}: {
  announcement: Announcement;
  featured?: boolean;
  /** Where the post opens. */
  basePath?: string;
}) {
  const { data: session } = useSession();
  const moderates = useModeratesFeed();
  const kind = kindOf(announcement);
  const preview = truncateWords(stripHtml(announcement.body), featured ? 60 : 32);
  const { totalCount, topReactions } = buildTopReactionsFromCounts(announcement.reactionCounts, 3);
  const meta = [
    formatRole(announcement.role),
    announcement.publishedAt ? format(new Date(announcement.publishedAt), "d MMM yyyy") : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const comments = announcement.commentCount;
  const mine = Boolean(announcement.createdById && announcement.createdById === session?.user?.id);

  const actions: RowAction[] = [];
  if (kind === "announcement" && moderates) {
    actions.push(
      {
        label: "Edit",
        icon: PencilIcon,
        href: `/dashboard/announcement/${announcement.id}/edit`,
      },
      {
        label: "Delete",
        icon: TrashIcon,
        destructive: true,
        host: <RemovePostDialog id={announcement.id} kind={kind} />,
      },
    );
  } else if ((kind === "shoutout" && (mine || moderates)) || (isCelebration(kind) && moderates)) {
    actions.push({
      label: "Remove",
      icon: TrashIcon,
      destructive: true,
      host: <RemovePostDialog id={announcement.id} kind={kind} />,
    });
  }

  return (
    <article
      className={cn(
        "relative flex min-w-0 flex-col gap-4 rounded-[20px] border border-line-soft bg-white p-5 transition-colors hover:border-line sm:p-6",
        featured && "lg:col-span-2",
      )}
    >
      {announcement.image ? (
        <div
          className={cn(
            "relative -mx-5 -mt-5 overflow-hidden rounded-t-[20px] bg-surface sm:-mx-6 sm:-mt-6",
            featured ? "aspect-[21/9]" : "aspect-[16/9]",
          )}
        >
          <Image
            src={announcement.image}
            alt=""
            fill
            unoptimized
            sizes={featured ? "(min-width: 1024px) 66vw, 100vw" : "(min-width: 1024px) 33vw, 100vw"}
            className="object-cover"
          />
        </div>
      ) : null}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatars name={announcement.createdBy} src={announcement.avatarUrl} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold capitalize text-ink">{announcement.createdBy}</p>
            <p className="truncate text-[13px] text-ink-3">{meta}</p>
          </div>
        </div>
        {actions.length ? (
          <div className="relative z-10 shrink-0">
            <RowActions label={`Actions for ${announcement.title}`} actions={actions} />
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col items-start gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <KindBadge post={announcement} />
          {announcement.value ? <ValueChip name={announcement.value.name} /> : null}
        </div>
        <h2 className={cn("font-display font-semibold tracking-[-0.01em] text-ink", featured ? "text-xl" : "text-lg")}>
          <Link
            href={`${basePath}/${announcement.id}`}
            className={cn(
              "rounded-sm text-inherit no-underline after:absolute after:inset-0 after:rounded-[20px] hover:text-primary",
              focusRing,
            )}
          >
            {announcement.title}
          </Link>
        </h2>
        <p className="text-sm leading-relaxed text-ink-2">{preview}</p>
        {announcement.subject && kind !== "announcement" ? (
          <SubjectLine subject={announcement.subject} className="mt-1" />
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line-faint pt-3.5 text-[13px] text-ink-2">
        {totalCount ? (
          <span className="flex items-center gap-2.5">
            {topReactions.map((reaction) => (
              <span key={reaction.type} className="tabular-nums">
                {reactionMap[reaction.type]} {reaction.count}
              </span>
            ))}
          </span>
        ) : (
          <span className="text-ink-3">No reactions yet</span>
        )}
        <span className="flex items-center gap-1.5">
          <MessageIcon className="size-4" />
          {comments} {comments === 1 ? "comment" : "comments"}
        </span>
      </div>
    </article>
  );
}
