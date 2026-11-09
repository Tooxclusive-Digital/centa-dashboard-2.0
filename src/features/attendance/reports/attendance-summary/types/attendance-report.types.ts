import type { MonthlySummary } from "@/types/attendance-reports.type";

export type AttendanceReportYearMonth = `${string}-${string}`; // "yyyy-MM"

/** Always measured up to today, whichever month is selected. */
export type AttendanceReportDashboard = {
  /** Percent of staff clocked in per day, oldest first, ending today. */
  sevenDayTrend: number[];
  wtdAttendanceRate: string;
  overtimeThisMonth: string;
  /** Formatted as "First Last (3)". */
  topLateArrivals: string[];
  departmentRates: { department: string; rate: string }[];
  rolling30DayAbsenteeismRate: string;
};

/** Days present and absent, keyed by department name. */
export type DepartmentAttendanceSummary = Record<
  string,
  { present: number; absent: number; total: number }
>;

export type AttendanceReportResponse = {
  dailySummary?: {
    dashboard?: AttendanceReportDashboard;
  };
  monthlySummary?: MonthlySummary[];
  departmentSummary?: DepartmentAttendanceSummary;
};
