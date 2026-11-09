"use client";

import { useState } from "react";
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  isWeekend,
  startOfMonth,
  startOfWeek,
} from "date-fns";

import { cn } from "@/lib/utils";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";

import InterviewDetailsModal from "./InterviewDetailsModal";

export type Interview = {
  id: string;
  scheduledFor: string;
  durationMins: number;
  stage: string;
  mode: string;
  meetingLink?: string;
  applicationId: string;
  candidateName?: string;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const stageName = (stage: string) => stage.replace(/_/g, " ");

export default function InterviewCalendar({
  month,
  interviews,
}: {
  month: Date;
  interviews: Interview[];
}) {
  const [selected, setSelected] = useState<Interview | null>(null);
  const [open, setOpen] = useState(false);

  const openInterview = (interview: Interview) => {
    setSelected(interview);
    setOpen(true);
  };

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month)),
    end: endOfWeek(endOfMonth(month)),
  });
  const inMonth = interviews
    .filter((interview) => isSameMonth(new Date(interview.scheduledFor), month))
    .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor));

  const chip = (interview: Interview) => (
    <button
      key={interview.id}
      type="button"
      onClick={() => openInterview(interview)}
      title={interview.candidateName}
      className="block w-full truncate rounded-md bg-primary-soft px-1.5 py-0.5 text-left text-[12px] font-medium capitalize text-primary"
    >
      {format(new Date(interview.scheduledFor), "h:mm a")} {interview.candidateName ?? stageName(interview.stage)}
    </button>
  );

  return (
    <DashboardCard title={format(month, "MMMM yyyy")}>
      <div className="hidden overflow-hidden rounded-xl border-l border-t border-[#EEF1F3] sm:block">
        <div className="grid grid-cols-7">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="border-b border-r border-[#EEF1F3] bg-[#FAFBFC] py-2 text-center text-[13px] font-medium text-ink-3"
            >
              {day}
            </div>
          ))}
          {days.map((date) => {
            const current = isSameMonth(date, month);
            return (
              <div
                key={date.toISOString()}
                className={cn(
                  "flex min-h-[124px] min-w-0 flex-col gap-1 border-b border-r border-[#EEF1F3] p-1.5",
                  isWeekend(date) || !current ? "bg-[#FAFBFC]" : "bg-white",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-[13px] font-medium tabular-nums",
                    isToday(date) ? "bg-primary text-white" : current ? "text-ink-2" : "text-ink-4",
                  )}
                >
                  {format(date, "d")}
                </span>
                {interviews.filter((item) => isSameDay(new Date(item.scheduledFor), date)).map(chip)}
              </div>
            );
          })}
        </div>
      </div>

      <div className="sm:hidden">
        {inMonth.length ? (
          <ul className="flex flex-col">
            {inMonth.map((interview) => (
              <li key={interview.id} className="border-t border-[#EEF1F3] first:border-t-0">
                <button
                  type="button"
                  onClick={() => openInterview(interview)}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium capitalize text-ink">
                      {interview.candidateName ?? stageName(interview.stage)}
                    </span>
                    <span className="block truncate text-[13px] capitalize text-ink-3">{stageName(interview.stage)}</span>
                  </span>
                  <span className="shrink-0 text-[13px] tabular-nums text-ink-2">
                    {format(new Date(interview.scheduledFor), "d MMM, h:mm a")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyNote>No interviews this month.</EmptyNote>
        )}
      </div>

      <InterviewDetailsModal isOpen={open} onClose={() => setOpen(false)} interview={selected} />
    </DashboardCard>
  );
}
