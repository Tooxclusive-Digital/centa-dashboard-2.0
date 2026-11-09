import type { AttendanceSummaryItem } from "../types/attendance.type";

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const pad = (n: number) => String(n).padStart(2, "0");

const clockedIn = (row: AttendanceSummaryItem) =>
  row.status === "present" || row.status === "late";

/** Headline numbers for a set of rows. Nobody's expected on weekends, holidays, leave or days off. */
export function summarizeDay(
  rows: Pick<AttendanceSummaryItem, "status" | "checkInTime">[],
) {
  const count = (status: AttendanceSummaryItem["status"]) =>
    rows.filter((row) => row.status === status).length;

  const present = count("present");
  const late = count("late");
  const absent = count("absent");
  const weekend = count("weekend");
  const holiday = count("holiday");
  const onLeave = count("on_leave");
  const dayOff = count("day_off");
  const expected = present + late + absent;

  const checkIns = rows.flatMap((row) =>
    row.checkInTime ? [toMinutes(row.checkInTime)] : [],
  );
  const average = checkIns.length
    ? Math.round(checkIns.reduce((sum, m) => sum + m, 0) / checkIns.length)
    : null;

  return {
    present,
    late,
    absent,
    weekend,
    holiday,
    onLeave,
    dayOff,
    clockedIn: present + late,
    rate: expected ? Math.round(((present + late) / expected) * 100) : null,
    averageCheckIn:
      average === null ? null : `${pad(Math.floor(average / 60))}:${pad(average % 60)}`,
  };
}

/** Share of each department that clocked in, lowest first. */
export function departmentRates(rows: AttendanceSummaryItem[]) {
  const totals = new Map<string, { in: number; expected: number }>();

  for (const row of rows) {
    if (row.status !== "present" && row.status !== "late" && row.status !== "absent") continue;
    const entry = totals.get(row.department) ?? { in: 0, expected: 0 };
    entry.expected += 1;
    if (clockedIn(row)) entry.in += 1;
    totals.set(row.department, entry);
  }

  return Array.from(totals, ([label, { in: present, expected }]) => ({
    label,
    percent: Math.round((present / expected) * 100),
    detail: `${present} of ${expected}`,
  })).sort((a, b) => a.percent - b.percent);
}
