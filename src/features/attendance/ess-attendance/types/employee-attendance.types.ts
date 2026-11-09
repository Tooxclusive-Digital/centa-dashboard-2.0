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
  status: AttendanceStatus;
};
