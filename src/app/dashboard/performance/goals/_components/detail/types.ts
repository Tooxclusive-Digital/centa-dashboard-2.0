import type { Kpi } from "@/features/kpis/kpi";

/** Response of GET /api/performance-goals/:id. */
export type TaskUpdate = {
  id: string;
  progress: number;
  /** For a measured task, the figure logged. */
  value?: string | null;
  note: string | null;
  createdAt: string;
  createdByName: string;
};

export type TaskComment = {
  isPrivate?: boolean | null;
  id: string;
  comment: string;
  createdAt: string;
  createdByName: string;
};

export type TaskAttachment = {
  id: string;
  fileName: string;
  fileUrl: string;
  comment: string | null;
  createdAt: string;
  uploadedByName: string;
};

export type TaskTeam = {
  sharedTaskId: string;
  name: string | null;
  members: { employeeId: string; goalId: string; name: string; avatarUrl: string | null; jobRole: string | null }[];
};

export type TaskDetail = {
  id: string;
  /** Set when this is one team task shared by several people. */
  team?: TaskTeam | null;
  title: string;
  description: string | null;
  startDate: string | null;
  dueDate: string | null;
  cycleId: string;
  cycleName: string;
  weight: number | null;
  status: string | null;
  isRecurring: boolean | null;
  avatarUrl: string | null;
  employee: string;
  employeeId: string;
  departmentName: string | null;
  office: string | null;
  manager: string | null;
  /** Latest progress; for a measured task, how far from start to target. */
  progress?: number;
  /** Set when the task is measured against a target figure. */
  kpi?: Kpi | null;
  /** Newest first. */
  updates: TaskUpdate[];
  comments: TaskComment[];
  attachments: TaskAttachment[];
};

const CLOSED_STATUSES = ["completed", "archived"];

export const isTaskClosed = (status: string | null) =>
  CLOSED_STATUSES.includes(status ?? "");
