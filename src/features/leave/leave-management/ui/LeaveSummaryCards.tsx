"use client";

import { addDays, format } from "date-fns";

import type { Leave } from "@/features/leave/types/leave.type";
import { CalendarIcon, CheckCircleIcon, ClockIcon, UsersIcon } from "@/shared/ui/icons";
import { StatTile } from "@/shared/ui/stat-tile";

const dayOf = (value: string) => value.slice(0, 10);
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
const sumDays = (leaves: Leave[]) =>
  leaves.reduce((sum, leave) => sum + Number(leave.totalDays ?? 0), 0);

function namesLine(names: string[]) {
  if (!names.length) return "Everyone’s in";
  const shown = names.slice(0, 2).join(", ");
  return names.length > 2 ? `${shown} +${names.length - 2}` : shown;
}

export default function LeaveSummaryCards({ leaves }: { leaves: Leave[] }) {
  const today = format(new Date(), "yyyy-MM-dd");
  const inThirtyDays = format(addDays(new Date(), 30), "yyyy-MM-dd");
  const year = today.slice(0, 4);

  const pending = leaves.filter((leave) => leave.status === "pending");
  const approved = leaves.filter((leave) => leave.status === "approved");
  const offToday = approved.filter(
    (leave) => dayOf(leave.startDate) <= today && dayOf(leave.endDate) >= today,
  );
  const startingSoon = approved.filter(
    (leave) => dayOf(leave.startDate) > today && dayOf(leave.startDate) <= inThirtyDays,
  );
  const approvedThisYear = approved.filter((leave) => dayOf(leave.startDate).startsWith(year));

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
      <StatTile
        icon={<ClockIcon />}
        label="Awaiting approval"
        value={pending.length}
        footer={pending.length ? `${plural(sumDays(pending), "day")} requested` : "All caught up"}
      />
      <StatTile
        icon={<UsersIcon />}
        label="Off today"
        value={offToday.length}
        footer={namesLine(offToday.map((leave) => leave.employeeName))}
      />
      <StatTile
        icon={<CalendarIcon />}
        label="Starting soon"
        value={startingSoon.length}
        footer="Approved, next 30 days"
      />
      <StatTile
        icon={<CheckCircleIcon />}
        label="Approved this year"
        value={plural(sumDays(approvedThisYear), "day")}
        footer={plural(approvedThisYear.length, "request")}
      />
    </div>
  );
}
