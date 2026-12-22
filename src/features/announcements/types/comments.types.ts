export type CommentReaction = {
  reactionType: string;
  count: string | number;
};

export type Comment = {
  id: string;
  createdBy: string;
  avatarUrl?: string | null;
  comment: string;
  createdAt: string;
  reactions?: CommentReaction[];
  /** Who wrote it: their user id. Older APIs don't say. */
  authorId?: string | null;
  /** Whether the signed-in person wrote it. */
  mine?: boolean;
};
