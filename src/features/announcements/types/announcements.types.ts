export type ReactionCount = {
  reactionType: string;
  count: string;
};

export type ReactionCounts = Record<string, number | string>;

export type Announcement = {
  id: string;
  title: string;
  body: string;
  image?: string | null;
  category: string | null;
  categoryId: string | null;
  role: string;
  createdBy: string;
  avatarUrl?: string | null;
  publishedAt: string | null;
  commentCount: number;
  reactionCounts: ReactionCounts;
};
