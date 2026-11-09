import Link from "next/link";

import { cn } from "@/lib/utils";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

import { formatDay } from "../../_components/detail-row";
import CommentForm from "./CommentForm";
import type { ReviewTask } from "./detail/types";
import {
  useRateTask,
  useTaskGrading,
  type GradedTask,
  type TaskGrading,
} from "./detail/use-task-grading";
import StarRatingInput from "./StarRatingInput";

interface GoalsSectionProps {
  goals: ReviewTask[];
  assessmentId: string;
  comment?: string;
  readOnly?: boolean;
  taskBasePath?: string;
}

function RatingRow({
  label,
  hint,
  value,
  editable,
  busy,
  onRate,
}: {
  label: string;
  hint?: string;
  value: number | null;
  editable: boolean;
  busy: boolean;
  onRate: (rating: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <div className="min-w-0">
        <p className="text-[13.5px] font-semibold text-ink">{label}</p>
        {hint ? <p className="text-[12.5px] text-ink-3">{hint}</p> : null}
      </div>
      {editable || value !== null ? (
        <StarRatingInput label={label} value={value ?? 0} onChange={onRate} disabled={!editable || busy} />
      ) : (
        <span className="text-[13px] text-ink-3">Not rated</span>
      )}
    </div>
  );
}

function TaskRatings({
  task,
  grading,
  assessmentId,
}: {
  task: GradedTask;
  grading: TaskGrading;
  assessmentId: string;
}) {
  const rate = useRateTask(assessmentId);
  const rateOwn = (rating: number) => rate.mutate({ path: `task-ratings/${task.goalId}`, rating });
  const rateTeam = (rating: number) => rate.mutate({ path: `team-results/${task.sharedTaskId}`, rating });

  return (
    <div className="mb-3.5 flex flex-col gap-2.5 rounded-xl bg-surface px-3.5 py-3">
      {task.isShared ? (
        <>
          <RatingRow
            label="Team result"
            hint={`One rating for all ${task.memberCount}${task.teamName ? ` in ${task.teamName}` : ""}. Counts for ${grading.teamWeight}%.`}
            value={task.teamRating}
            editable={grading.editable}
            busy={rate.isPending}
            onRate={rateTeam}
          />
          <RatingRow
            label="Their contribution"
            hint={`Just this person. Counts for ${100 - grading.teamWeight}%.`}
            value={task.rating}
            editable={grading.editable}
            busy={rate.isPending}
            onRate={rateOwn}
          />
        </>
      ) : (
        <RatingRow
          label="Rating"
          value={task.rating}
          editable={grading.editable}
          busy={rate.isPending}
          onRate={rateOwn}
        />
      )}
    </div>
  );
}

export default function GoalsSection({
  goals,
  assessmentId,
  comment,
  readOnly = false,
  taskBasePath = "/dashboard/performance/goals",
}: GoalsSectionProps) {
  const { data: grading } = useTaskGrading(assessmentId);
  const gradingOn = grading?.enabled ? grading : null;
  const gradedById = new Map(gradingOn?.tasks.map((task) => [task.goalId, task]));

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
            const graded = gradedById.get(task.id);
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
                      {graded?.isShared ? " · Team task" : ""}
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
                {gradingOn && graded ? (
                  <TaskRatings task={graded} grading={gradingOn} assessmentId={assessmentId} />
                ) : null}
              </li>
            );
          })}
        </ul>
        {gradingOn && gradingOn.suggestedScore !== null ? (
          <p className="border-t border-[#EEF1F3] pt-4 text-sm text-ink-2">
            Suggested score{" "}
            <span className="font-semibold tabular-nums text-ink">{gradingOn.suggestedScore} / 100</span>
            , from {gradingOn.ratedCount} of {gradingOn.totalCount} tasks. It carries into the Conclusion.
          </p>
        ) : null}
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
