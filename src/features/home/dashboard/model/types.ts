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

