export interface AttendanceSummaryItem {
  employeeId: string;
  name: string;
  department: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  status: "present" | "late" | "absent" | "weekend" | "holiday" | "on_leave" | "day_off";
  employeeNumber: string;
  totalWorkedMinutes: number | null;
}

export interface AttendanceMetrics {
  /** Null when there was nothing yesterday to compare with. */
  attendanceChangePercent: number | null;
  lateChangePercent: number | null;
}

export interface AttendanceDetails {
  date: string;
  totalEmployees: number;
  present: number;
  absent: number;
  late: number;
  attendanceRate: string;
}
