/** Response of GET /api/team/overview. */
export type TodayStatus = "present" | "late" | "absent" | "on_leave" | "weekend" | "holiday" | "not_rostered";

export type TeamMember = {
  id: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  jobRole: string | null;
  department: string | null;
  isDirect: boolean;
  managerName: string | null;
  today: { status: TodayStatus; checkInTime: string | null };
  tasks: { open: number; overdue: number; waitingApproval: number; progress: number };
  review: { id: string; status: string | null } | null;
  canStartReview: boolean;
};

export type TeamLeave = {
  id: string;
  employeeId: string;
  name: string;
  avatarUrl: string | null;
  leaveType: string;
  startDate: string;
  endDate: string;
  status: "approved" | "pending";
};

export type ComingUp = {
  kind: "probation" | "birthday" | "anniversary" | "one_on_one";
  /** A one-to-one: which, and when exactly. */
  meetingId?: string;
  at?: string;
  employeeId: string;
  name: string;
  avatarUrl: string | null;
  date: string;
  inDays: number;
  years: number | null;
  probationReview: { status: string; recommendation: string; decisionNote: string | null } | null;
  canRecommend: boolean;
};

export type ManagerTask = {
  kind: "onboarding" | "offboarding";
  id: string;
  title: string;
  employeeId: string;
  employeeName: string;
};

export type TeamOverview = {
  today: string;
  cycle: { id: string; name: string; endDate: string } | null;
  people: TeamMember[];
  leave: TeamLeave[];
  comingUp: ComingUp[];
  managerTasks: ManagerTask[];
  canCalibrate: boolean;
};
