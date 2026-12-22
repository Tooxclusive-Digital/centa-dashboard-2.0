"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { format } from "date-fns";
import { useSession } from "next-auth/react";
import { useState } from "react";

import CommentCard from "@/features/announcements/comments/ui/comment-card";
import CommentForm from "@/features/announcements/comments/ui/comment-form";
import { useBlockedIds } from "@/features/chat/safety";
import { ReportDialog, type ReportTarget } from "@/features/chat/ui/report-dialog";
import { isCelebration, useModeratesFeed } from "@/features/feed/api";
import { KindBadge, SubjectLine, ValueChip } from "@/features/feed/ui/post-parts";
import { RemovePostDialog } from "@/features/feed/ui/remove-post-dialog";
import { Avatars } from "@/shared/ui/avatars";
import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { RichTextViewer } from "@/shared/ui/RichTextViewer";

import { formatRole } from "../../lib/role";
import ReactionButton from "../../reactions/reaction-button";
import { useAnnouncementDetail } from "../hooks/use-announcement-detail";

/** One post, with its reactions and comments. */
export function AnnouncementDetailView() {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const { data: session } = useSession();
  const moderates = useModeratesFeed();
  const blockedIds = useBlockedIds();
  const [reporting, setReporting] = useState<ReportTarget | null>(null);
  const { data, isPending, refetch } = useAnnouncementDetail();
  const isEss = pathname.startsWith("/ess");
  const feedHref = isEss ? "/ess/announcement" : "/dashboard/announcement";

  const back = <BackButton href={feedHref} label="Back to feed" className="mb-0" />;

  if (isPending) {
    return (
      <div className="flex max-w-[840px] flex-col gap-6">
        {back}
        <Skeleton className="h-[420px] rounded-[20px]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex max-w-[840px] flex-col gap-6">
        {back}
        <LoadError message="This post didn’t load." onRetry={() => refetch()} />
      </div>
    );
  }

  const { announcement, likeCount, likedByCurrentUser, author, subject, value } = data;
  const comments = data.comments.filter((c) => !c.authorId || !blockedIds.has(c.authorId));
  const kind = data.kind ?? announcement.kind ?? "announcement";
  const mine = Boolean(author?.userId && author.userId === session?.user?.id);
  const canEdit = kind === "announcement" && moderates && !isEss;
  const canRemove =
    (kind === "shoutout" && (mine || moderates)) || (isCelebration(kind) && moderates);
  const byline = [
    formatRole(author?.role),
    announcement.publishedAt ? format(new Date(announcement.publishedAt), "d MMMM yyyy") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex max-w-[840px] flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        {back}
        {canEdit || canRemove ? (
          <div className="flex items-center gap-2">
            {canEdit ? (
              <Button variant="outline" asChild>
                <Link href={`/dashboard/announcement/${announcement.id}/edit`}>Edit</Link>
              </Button>
            ) : null}
            {canRemove ? (
              <RemovePostDialog
                id={announcement.id}
                kind={kind}
                onRemoved={() => router.push(feedHref)}
                trigger={<Button variant="outline">Remove</Button>}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      <article className="flex flex-col gap-5 rounded-[20px] border border-line-soft bg-white p-5 sm:p-7">
        <header className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <KindBadge post={{ kind, category: null }} />
            {value ? <ValueChip name={value.name} /> : null}
          </div>
          <h1 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[30px]">
            {announcement.title}
          </h1>
          {author ? (
            <div className="flex min-w-0 items-center gap-3">
              <Avatars name={author.name} src={author.avatarUrl} size="sm" />
              <p className="min-w-0 truncate text-sm text-ink-3">
                <span className="font-semibold capitalize text-ink">{author.name}</span>
                {byline ? ` · ${byline}` : null}
              </p>
            </div>
          ) : announcement.publishedAt ? (
            <p className="text-sm text-ink-3">{format(new Date(announcement.publishedAt), "d MMMM yyyy")}</p>
          ) : null}
        </header>

        {announcement.image ? (
          <Image
            src={announcement.image}
            alt=""
            width={1280}
            height={640}
            unoptimized
            className="max-h-[380px] w-full rounded-2xl object-cover"
          />
        ) : null}

        <div className="prose prose-md rich-text-viewer max-w-none">
          <RichTextViewer html={announcement.body} />
        </div>

        {subject && kind !== "announcement" ? (
          <SubjectLine subject={subject} className="rounded-2xl bg-surface p-3" />
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-faint pt-3.5">
          <ReactionButton
            announcementId={announcement.id}
            reactionCounts={likeCount}
            userHasReacted={likedByCurrentUser}
          />
          {author?.userId && !mine ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setReporting({ kind: "post", id: announcement.id, name: author.name, quote: announcement.title })
              }
            >
              Report this post
            </Button>
          ) : null}
        </div>
        <ReportDialog target={reporting} onClose={() => setReporting(null)} />
      </article>

      <DashboardCard title={comments.length ? `Comments (${comments.length})` : "Comments"}>
        <CommentForm announcementId={announcement.id} />
        {comments.length ? (
          <ul className="flex flex-col">
            {comments.map((comment) => (
              <CommentCard key={comment.id} comment={comment} />
            ))}
          </ul>
        ) : null}
      </DashboardCard>
    </div>
  );
}
