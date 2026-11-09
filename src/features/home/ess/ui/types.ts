import type { BirthdayEntry } from "@/features/home/dashboard/model/types";

/** Shape of GET /api/company/employee-summary/:id. */
export type EssSummary = {
  allHolidays: { id: string; date: string; name: string; type: string }[];
  /** Approved leave happening now or in the coming months, soonest first. */
  recentLeaves: { leaveType: string; startDate: string; endDate: string }[];
  announcements: {
    id: string;
    title: string;
    body: string;
    createdAt: string;
    category: string;
  }[];
  leaveBalance: { total: number; breakdown: { type: string; balance: number }[] };
  pendingChecklists: {
    statusId: string;
    checkListStatus: string;
    checklistId: string;
    title: string;
    dueDaysAfterStart: number;
    /** The employee's employment start date. */
    startDate: string;
  }[];
  upcomingBirthdays: BirthdayEntry[];
};
