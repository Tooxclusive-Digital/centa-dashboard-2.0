"use client";

import { format } from "date-fns";
import BackButton from "@/shared/ui/back-button";
import { MessageIcon } from "@/shared/ui/icons";
import { usePathname } from "next/navigation";
import Loading from "@/shared/ui/loading";
import { RichTextViewer } from "@/shared/ui/RichTextViewer";

import { useAnnouncementDetail } from "../hooks/use-announcement-detail";

// Use your feature-based components if you moved them already:
import CommentForm from "@/features/announcements/comments/ui/comment-form";
import CommentCard from "@/features/announcements/comments/ui/comment-card";
import ReactionButton from "../../reactions/reaction-button";

export function AnnouncementDetailView() {
  const pathname = usePathname();
  const { data, isLoading, isError } = useAnnouncementDetail();

  if (isLoading || !data) return <Loading />;
  if (isError) return <div>Error loading announcement</div>;

  const { announcement, likeCount, likedByCurrentUser, comments } = data;

  const essPath = pathname.includes("/ess");

  return (
    <div className={`flex max-w-[840px] flex-col gap-6 ${essPath ? "" : "p-5"}`}>
      <BackButton
        href={essPath ? "/ess" : "/dashboard/announcement"}
        label={essPath ? "Back to home" : "Back to announcements"}
        className="mb-0"
      />

      <section className="rounded-[20px] border border-line-soft bg-white p-5 sm:p-7">
        <h1 className="mb-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[30px]">{announcement.title}</h1>

        {announcement.publishedAt ? (
          <p className="mb-5 text-sm text-ink-3">
            Published {format(new Date(announcement.publishedAt), "d MMMM yyyy")}
          </p>
        ) : null}

        <div className="prose prose-md mb-8 rich-text-viewer">
          <RichTextViewer html={announcement.body} />
        </div>

        <div className="relative flex items-center justify-between border-t border-[#EEF1F3] pt-4">
          <div className="flex items-center gap-6 text-ink-2">
            <div className="flex items-center gap-2 text-sm">
              <MessageIcon className="size-5" />
              <span>{comments.length} {comments.length === 1 ? "comment" : "comments"}</span>
            </div>

            <ReactionButton
              announcementId={announcement.id}
              reactionCounts={likeCount}
              userHasReacted={likedByCurrentUser}
            />
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-ink">Comments</h2>

        {comments.length === 0 ? (
          <p className="text-sm text-ink-3">No comments yet.</p>
        ) : null}

        {comments.map((comment) => (
          <CommentCard key={comment.id} comment={comment} />
        ))}

        <CommentForm announcementId={announcement.id} />
      </div>
    </div>
  );
}
