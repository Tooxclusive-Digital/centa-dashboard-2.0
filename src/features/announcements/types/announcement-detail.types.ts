import { ReactionCount } from "./announcements.types";
import type { Comment } from "./comments.types";

export type AnnouncementDetail = {
  announcement: {
    id: string;
    title: string;
    body: string;
    publishedAt?: string | null;
    image?: string | null;
  };
  likeCount: ReactionCount[];
  likedByCurrentUser: boolean;
  comments: Comment[];
};
