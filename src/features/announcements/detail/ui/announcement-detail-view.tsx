"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { format } from "date-fns";

import CommentCard from "@/features/announcements/comments/ui/comment-card";
import CommentForm from "@/features/announcements/comments/ui/comment-form";
import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { RichTextViewer } from "@/shared/ui/RichTextViewer";

import ReactionButton from "../../reactions/reaction-button";
import { useAnnouncementDetail } from "../hooks/use-announcement-detail";

export function AnnouncementDetailView() {
  const pathname = usePathname() ?? "";
  const { data, isPending, refetch } = useAnnouncementDetail();
  const isEss = pathname.startsWith("/ess");

  const back = (
    <BackButton
      href={isEss ? "/ess" : "/dashboard/announcement"}
      label={isEss ? "Back to home" : "Back to announcements"}
      className="mb-0"
    />
  );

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
        <LoadError message="This announcement didn’t load." onRetry={() => refetch()} />
      </div>
    );
  }

  const { announcement, likeCount, likedByCurrentUser, comments } = data;

  return (
    <div className="flex max-w-[840px] flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        {back}
        {isEss ? null : (
          <Button variant="outline" asChild>
            <Link href={`/dashboard/announcement/${announcement.id}/edit`}>Edit</Link>
          </Button>
        )}
      </div>

      <article className="flex flex-col gap-5 rounded-[20px] border border-line-soft bg-white p-5 sm:p-7">
        <header>
          <h1 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[30px]">
            {announcement.title}
          </h1>
          {announcement.publishedAt ? (
            <p className="mt-1.5 text-sm text-ink-3">
              {format(new Date(announcement.publishedAt), "d MMMM yyyy")}
            </p>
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

        <div className="border-t border-line-faint pt-3.5">
          <ReactionButton
            announcementId={announcement.id}
            reactionCounts={likeCount}
            userHasReacted={likedByCurrentUser}
          />
        </div>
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
