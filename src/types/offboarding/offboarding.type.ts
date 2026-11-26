/** pending: started but not confirmed; in_progress; completed: every task done. */
export type OffboardingStatus = "pending" | "in_progress" | "completed";

/** A row in the offboarding list. */
export type OffboardingSession = {
  id: string;
  /** Returned by the API; needed to fetch that employee's record. */
  employeeId: string;
  employeeName: string;
  avatarUrl: string | null;
  jobRole: string | null;
  department: string | null;
  terminationType: string | null;
  terminationReason: string | null;
  /** Their last day, yyyy-mm-dd. */
  terminationDate: string;
  startedAt: string | null;
  /** True once they have left (the day after their last day). */
  left: boolean;
  status: OffboardingStatus;
  checklist: { id: string; name: string; completed: boolean }[];
  progress: { completed: number; total: number; percent: number };
};

export type OffboardingTask = {
  id: string;
  name: string;
  description: string | null;
  assignee: "hr" | "manager";
  isAssetReturnStep: boolean;
  assetId: string | null;
  dueOffsetDays: number | null;
  /** yyyy-mm-dd */
  dueDate: string;
  completed: boolean;
  completedAt: string | null;
  completedBy: { id: string; name: string } | null;
};

/** One leaver's offboarding, as its page shows it. */
export type OffboardingDetail = {
  id: string;
  status: OffboardingStatus;
  terminationTypeId: string | null;
  terminationType: string | null;
  terminationReasonId: string | null;
  terminationReason: string | null;
  terminationDate: string;
  eligibleForRehire: boolean;
  notes: string | null;
  startedAt: string | null;
  completedAt: string | null;
  /** When they left; null until the day after their last day. */
  leftAt: string | null;
  leaverStatus: "resigned" | "terminated";
  employee: {
    id: string;
    name: string;
    firstName: string;
    lastName: string;
    employeeNumber: string | null;
    email: string | null;
    employmentStatus: string;
    employmentStartDate: string | null;
    employmentEndDate: string | null;
    avatarUrl: string | null;
    jobRole: string | null;
    department: string | null;
    manager: { id: string; name: string } | null;
  };
  directReports: { id: string; name: string; jobRole: string | null }[];
  checklist: OffboardingTask[];
  progress: { completed: number; total: number; percent: number };
};

/** Types, reasons and checklist templates from /api/offboarding-config. */
export type OffboardingConfig = {
  types: { id: string; name: string; isGlobal?: boolean }[];
  reasons: { id: string; name: string; isGlobal?: boolean }[];
  checklist: {
    id: string;
    name: string;
    description?: string | null;
    isAssetReturnStep?: boolean;
    assignee?: "hr" | "manager";
    dueOffsetDays?: number | null;
    isGlobal?: boolean;
  }[];
};
