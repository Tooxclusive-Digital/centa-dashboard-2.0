export type ReactionCount = {
  reactionType: string;
  count: string;
};

export type ReactionCounts = Record<string, number | string>;

/** What a feed post is: HR's own post, a celebration or a shoutout. */
export type FeedKind = "announcement" | "birthday" | "anniversary" | "welcome" | "shoutout";

/** Who a celebration or shoutout is about. */
export type FeedSubject = {
  employeeId: string;
  name: string;
  avatarUrl: string | null;
  jobTitle: string | null;
  department: string | null;
};

export type FeedValue = { id: string; name: string };

export type Announcement = {
  id: string;
  /** Older APIs send no kind: treat it as an announcement. */
  kind?: FeedKind;
  title: string;
  body: string;
  image?: string | null;
  category: string | null;
  categoryId: string | null;
  /** Null on celebrations, which the company signs. */
  role: string | null;
  createdBy: string;
  /** The author's user ID; null on celebrations. */
  createdById?: string | null;
  avatarUrl?: string | null;
  publishedAt: string | null;
  commentCount: number;
  reactionCounts: ReactionCounts;
  subject?: FeedSubject | null;
  value?: FeedValue | null;
  /** How many years a work anniversary marks. */
  years?: number | null;
};
