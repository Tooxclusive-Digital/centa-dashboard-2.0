import Link from "next/link";

import { cn } from "@/lib/utils";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

import { formatDay } from "../../_components/detail-row";
import CommentForm from "./CommentForm";
import type { ReviewTask } from "./detail/types";

interface GoalsSectionProps {
  goals: ReviewTask[];
  assessmentId: string;
  comment?: string;
  readOnly?: boolean;
  taskBasePath?: string;
}

export default function GoalsSection({
  goals,
  assessmentId,
  comment,
  readOnly = false,
  taskBasePath = "/dashboard/performance/goals",
}: GoalsSectionProps) {
  if (!goals.length) {
    return (
      <DashboardCard title="Tasks">
        <EmptyNote>No tasks assigned in this cycle.</EmptyNote>
      </DashboardCard>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <DashboardCard title="Tasks" description="Active and completed tasks in this cycle">
        <ul className="flex flex-col">
          {goals.map((task) => {
            const progress = Math.min(Math.max(task.progress, 0), 100);
            return (
              <li key={task.id} className="border-t border-[#EEF1F3] first:border-t-0">
                <Link
                  href={`${taskBasePath}/${task.id}`}
                  className={cn(
                    "group flex flex-col gap-3 rounded-lg py-3.5 no-underline sm:flex-row sm:items-center sm:justify-between sm:gap-5",
                    focusRing,
                  )}
                >
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-ink transition-colors group-hover:text-primary">
                      {task.title}
                    </p>
                    <p className="mt-0.5 text-[13px] text-ink-3">
                      Due {formatDay(task.dueDate)}
                      {task.weight != null ? ` · Weight ${task.weight}%` : ""}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-4">
                    <div className="flex w-32 items-center gap-2.5">
                      <div
                        role="progressbar"
                        aria-label={`${task.title} progress`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={progress}
                        className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EDF0F2]"
                      >
                        <div
                          className="h-1.5 rounded-full bg-[#1C8792]"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="w-9 text-right text-[13px] font-semibold tabular-nums text-ink">
                        {progress}%
                      </span>
                    </div>
                    <StatusBadge status={task.status as StatusBadgeProps["status"]} />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </DashboardCard>

      <CommentForm
        name="goalsComment"
        assessmentId={assessmentId}
        comment={comment}
        readOnly={readOnly}
      />
    </div>
  );
}
