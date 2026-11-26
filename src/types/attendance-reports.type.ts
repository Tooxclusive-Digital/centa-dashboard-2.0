export type MonthlySummary = {
  /** Links to the profile; `employeeId` is the employee number. */
  employeeUuid: string;
  employeeId: string;
  name: string;
  present: number;
  late: number;
  absent: number;
  onLeave: number;
  holidays: number;
  penalties: number;
  /** Days that counted as half days; also counted as present or late. */
  halfDays?: number;
};
