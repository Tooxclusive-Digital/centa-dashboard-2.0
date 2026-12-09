import type { Employee } from "@/types/employees.type";
import type { payrollOverview } from "@/types/analytics.type";

export interface BirthdayEntry {
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string | null;
  /** MM-DD — the year is intentionally not exposed. */
  birthdayMonthDay: string;
  nextOccurrence: string;
  daysAway: number;
}

/** Shape of GET /api/company/summary (unchanged). */
export interface SummaryData {
  totalEmployees: number;
  newStartersCount: number;
  leaversCount: number;
  previousMonth: {
    totalEmployees: number;
    newStartersCount: number;
    leaversCount: number;
  };
  allHolidays: { date: string; name: string }[];
  allEmployees: Employee[];
  companyName: string;
  allDepartments: {
    department: string;
    employees: number;
    fill: string;
    percent: string;
  }[];
  payrollSummary: payrollOverview[];
  recentLeaves: {
    name: string;
    startDate: Date | string;
    endDate: Date | string;
    leaveType: string;
  }[];
  attendanceSummary: {
    month: string;
    present: number;
    absent: number;
    late: number;
  }[];
  announcements: { id: string; title: string }[];
  upcomingBirthdays: BirthdayEntry[];
  onboardingTaskCompleted: boolean;
}


/** GET /api/attendance-report/not-in-today: who isn't in today, and why. */
export interface NotInToday {
  /** The company's today, yyyy-MM-dd. */
  date: string;
  /** Absent first, then no shift; each by name. */
  rows: {
    employeeId: string;
    name: string;
    department: string | null;
    avatarUrl: string | null;
    /** absent: due in and not clocked in. no_shift: not on today's rota. */
    reason: "absent" | "no_shift";
    /** For absent: their start time, "HH:mm". */
    dueAt: string | null;
  }[];
}
