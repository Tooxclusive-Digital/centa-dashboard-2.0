/** Response of GET /api/performance-report/overview. */
export type OverviewCycle = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string | null;
};

export type TaskPerformance = {
  totalGoals: number;
  completedGoals: number;
  overdueGoals: number;
};

export type FeedbackActivity = {
  peerCount: number;
  managerCount: number;
  selfCount: number;
  avgPerEmployee: number;
  /** 0–1 */
  anonymityRate: number;
};

export type AssessmentActivity = {
  total: number;
  submitted: number;
  inProgress: number;
  notStarted: number;
  avgScore: number;
  recommendationCounts: Record<string, number>;
};

export type TopEmployee = {
  employeeId: string;
  employeeName: string;
  departmentName: string | null;
  jobRoleName: string | null;
  finalScore: number;
  promotionRecommendation: string | null;
};

export type PerformanceOverview = {
  performanceCycle: OverviewCycle | null;
  goalPerformance: TaskPerformance;
  feedbackActivity: FeedbackActivity;
  assessmentActivity: AssessmentActivity;
  /** Up to five people, highest score in the active cycle first. */
  topEmployees: TopEmployee[];
};

/** "not_started" → "Not started" */
export function humanize(value: string) {
  const s = value.replace(/[_-]+/g, " ").trim().toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Text, soft background and ink for a promotion recommendation. */
export function recommendationTone(value: string) {
  switch (value.toLowerCase()) {
    case "promote":
      return "bg-success-soft text-success-ink";
    case "hold":
      return "bg-warning-soft text-warning-ink";
    case "exit":
      return "bg-danger-soft text-danger-ink";
    default:
      return "bg-surface text-ink-2";
  }
}
