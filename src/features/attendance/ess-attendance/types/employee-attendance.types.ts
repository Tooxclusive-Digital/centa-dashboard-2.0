export type AttendanceStatus =
  | "present"
  | "late"
  | "absent"
  | "weekend"
  | "holiday"
  | "on_leave"
  | "day_off";

export type AttendanceRecord = {
  date: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  /** Null until they clock out, which can be the next day. */
  workedMinutes?: number | null;
  status: AttendanceStatus;
  /** A short day that counted as a half day. */
  isHalfDay?: boolean;
};
