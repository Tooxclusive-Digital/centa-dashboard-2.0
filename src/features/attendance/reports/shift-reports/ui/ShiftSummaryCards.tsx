"use client";

import { CalendarIcon, CheckCircleIcon, GridIcon, UsersIcon } from "@/shared/ui/icons";
import { StatTile } from "@/shared/ui/stat-tile";
import type { MonthlySummary, ShiftBreakdownRow } from "@/types/shift.type";

export function ShiftSummaryCards({
  summary,
  breakdown,
}: {
  summary: MonthlySummary;
  breakdown: ShiftBreakdownRow[];
}) {
  const scheduled = breakdown.reduce((sum, row) => sum + Number(row.daysScheduled), 0);
  const present = breakdown.reduce((sum, row) => sum + Number(row.daysPresent), 0);

  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-5 xl:grid-cols-4">
      <StatTile icon={<CalendarIcon />} label="Shifts rostered" value={Number(summary.totalShifts)} />
      <StatTile icon={<UsersIcon />} label="People rostered" value={Number(summary.uniqueEmployees)} />
      <StatTile icon={<GridIcon />} label="Shift types" value={Number(summary.uniqueShiftTypes)} />
      <StatTile
        icon={<CheckCircleIcon />}
        label="Turnout"
        value={scheduled ? `${Math.round((Math.min(present, scheduled) / scheduled) * 100)}%` : "–"}
        footer="Rostered shifts with a clock-in"
      />
    </div>
  );
}
