import type { FeedKind, FeedSubject, FeedValue, ReactionCount } from "./announcements.types";
import type { Comment } from "./comments.types";

export type AnnouncementDetail = {
  announcement: {
    id: string;
    title: string;
    body: string;
    publishedAt?: string | null;
    image?: string | null;
    kind?: FeedKind;
  };
  likeCount: ReactionCount[];
  likedByCurrentUser: boolean;
  comments: Comment[];
  /** Older APIs send none of these. */
  kind?: FeedKind;
  subject?: FeedSubject | null;
  value?: FeedValue | null;
  years?: number | null;
  /** Who posted it; the company, for celebrations. */
  author?: {
    name: string;
    avatarUrl: string | null;
    role: string | null;
    /** Null on celebrations. */
    userId: string | null;
  } | null;
};
