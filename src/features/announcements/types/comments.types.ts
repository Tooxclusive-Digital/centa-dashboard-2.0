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
};
