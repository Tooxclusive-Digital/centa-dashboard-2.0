/** Shapes returned by /api/approvals. */
export type ApprovalKind = "leave" | "expense" | "asset" | "task" | "timesheet" | "probation";

export type ApprovalItem = {
  kind: ApprovalKind;
  id: string;
  employeeId: string;
  requester: {
    name: string;
    avatarUrl: string | null;
    jobRole: string | null;
    department: string | null;
  };
  title: string;
  detail: string | null;
  startDate: string | null;
  endDate: string | null;
  days: number | null;
  amount: number | null;
  urgency: string | null;
  receiptUrl: string | null;
  clockIn: string | null;
  clockOut: string | null;
  recommendation: "confirm" | "extend" | "end" | null;
  submittedAt: string | null;
  ageDays: number;
  step: { label: string; number: number; total: number };
  /** Why it's in this inbox. */
  reason: "yours" | "delegated" | "escalated";
  /** The usual approver, when it isn't you. */
  onBehalfOf: string | null;
};

export type ApprovalTiming = { remindAfterDays: number; escalateAfterDays: number };

export type ApprovalsInbox = { items: ApprovalItem[]; timing: ApprovalTiming };

export type ApprovalsSummary = { count: number; escalated: number; relevant: boolean; hasTeam: boolean };

export type Delegation = {
  id: string;
  startsOn: string;
  endsOn: string;
  note: string | null;
  active: boolean;
  person: { name: string; avatarUrl: string | null };
};

export type Delegations = { outgoing: Delegation[]; incoming: Delegation[] };

export type Decision = "approve" | "reject";
