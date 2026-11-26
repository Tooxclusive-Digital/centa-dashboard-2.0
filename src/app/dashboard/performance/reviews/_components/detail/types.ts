export type ReviewQuestion = {
  questionId: string;
  question: string;
  type: string;
  response?: string | number | null;
  /** The choices for a dropdown question. */
  options?: string[] | null;
  /** It must be answered before the review can be submitted. */
  isMandatory?: boolean | null;
};

/** Questions keyed by competency name. */
export type QuestionGroups = Record<string, ReviewQuestion[]>;

export type ReviewTask = {
  id: string;
  title: string;
  dueDate: string | null;
  weight: number | null;
  status: string;
  progress: number;
};

export type ReviewFeedback = {
  id: string;
  type: string;
  createdAt: string;
  senderName: string;
  questionsCount: number;
};

export type ReviewAttendance = {
  totalDays: number;
  present: number;
  absent: number;
  late: number;
};

export type ReviewSection = "questionnaire" | "goals" | "feedback" | "attendance";

/** Sections are only present when the review's template includes them. */
export type ReviewDetail = {
  id: string;
  type: string;
  status: "not_started" | "in_progress" | "submitted";
  createdAt: string;
  submittedAt: string | null;
  cycleId: string;
  cycleName: string | null;
  dueDate: string | null;
  templateName: string;
  revieweeId: string;
  revieweeName: string;
  revieweeAvatar: string | null;
  departmentName: string | null;
  reviewerId: string;
  reviewerName: string;
  sectionComments: { section: string; comment: string }[];
  questions?: QuestionGroups;
  goals?: ReviewTask[];
  feedback?: ReviewFeedback[];
  attendance?: ReviewAttendance;
  /** What the signed-in person can do; worked out by the API. */
  viewer: { isReviewer: boolean; isHr: boolean; isReviewee?: boolean };
};

export type ConclusionStatus = "draft" | "pending_hr" | "needs_changes" | "approved";

export type ReviewConclusion = {
  summary: string | null;
  strengths: string | null;
  areasForImprovement: string | null;
  finalScore: number | null;
  suggestedScore?: number | null;
  scoreAdjustmentReason?: string | null;
  promotionRecommendation: string | null;
  reviewStatus: ConclusionStatus;
  changesRequestNote: string | null;
  /** The template asks the employee and reviewer to sign the final report. */
  requireSignature?: boolean;
  employeeSignedAt?: string | null;
  reviewerSignedAt?: string | null;
};

/** Everything that shows a review's status or a count of reviews. */
export const REVIEW_REFETCH_KEYS =
  "assessment reviews reviews-counts performance-overview";

export const commentFor = (review: ReviewDetail, section: ReviewSection) =>
  review.sectionComments.find((c) => c.section === section)?.comment ?? "";

/** False for empty editor output such as "<p></p>". */
export const hasText = (html: string) =>
  html.replace(/<[^>]*>/g, "").trim().length > 0;

const isAnswered = (q: ReviewQuestion) => String(q.response ?? "").trim() !== "";

export function countAnswers(groups: QuestionGroups) {
  const questions = Object.values(groups).flat();
  return { answered: questions.filter(isAnswered).length, total: questions.length };
}

/** Average out of 5 per competency. Unanswered questions don't count as zero. */
export function competencyScores(groups: QuestionGroups) {
  return Object.entries(groups).flatMap(([competency, questions]) => {
    const scorable = questions.filter((q) => q.type === "rating" || q.type === "yes_no");
    if (scorable.length === 0) return [];

    const values = scorable
      .filter(isAnswered)
      .map((q) => (q.type === "rating" ? Number(q.response) : q.response === "yes" ? 5 : 0));
    const score = values.length
      ? values.reduce((sum, value) => sum + value, 0) / values.length
      : null;

    return [{ competency, score }];
  });
}
