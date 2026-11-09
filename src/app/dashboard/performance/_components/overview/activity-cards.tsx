"use client";

import { cn } from "@/lib/utils";
import {
  CardLink,
  DashboardCard,
  EmptyNote,
  Figure,
} from "@/shared/ui/dashboard-card";
import { AlertCircleIcon } from "@/shared/ui/icons";
import { PersonAvatar } from "@/shared/ui/person-avatar";

import { SegmentLegend, SegmentedBar, type Segment } from "@/shared/ui/segmented-bar";
import {
  humanize,
  recommendationTone,
  type AssessmentActivity,
  type FeedbackActivity,
  type TaskPerformance,
  type TopEmployee,
} from "./types";

// Validated with gaps and a legend: teal/coral/amber (tasks), teal/amber (assessments).
const DONE = "#00809A";
const LATE = "#F2546B";
const IN_FLIGHT = "#B8790A";
const NOT_STARTED = "#AEB7C0";
const FEEDBACK_BAR = "#1C8792";

const oneDecimal = (n: number) => n.toFixed(1).replace(/\.0$/, "");

export function AssessmentsCard({
  data,
  cycleId,
}: {
  data: AssessmentActivity;
  cycleId: string;
}) {
  const segments: Segment[] = [
    { label: "Submitted", value: data.submitted, color: DONE },
    { label: "In progress", value: data.inProgress, color: IN_FLIGHT },
    { label: "Not started", value: data.notStarted, color: NOT_STARTED },
  ];
  const recommendations = Object.entries(data.recommendationCounts ?? {}).filter(
    ([key, count]) => key !== "none" && count > 0,
  );

  return (
    <DashboardCard
      title="Assessments"
      description="In this cycle"
      action={
        <CardLink href={`/dashboard/performance/reviews/${cycleId}`}>View all</CardLink>
      }
    >
      {data.total > 0 ? (
        <>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Figure
              value={data.avgScore > 0 ? oneDecimal(data.avgScore) : "–"}
              label="Average score"
            />
            <Figure value={String(data.total)} label="Assessments" divided />
          </div>
          <SegmentedBar label="Assessment status" segments={segments} />
          <SegmentLegend segments={segments} />
          {recommendations.length > 0 ? (
            <div className="flex flex-col gap-2 border-t border-[#EEF1F3] pt-4">
              <span className="text-[13px] text-ink-3">Recommendations</span>
              <div className="flex flex-wrap gap-2">
                {recommendations.map(([key, count]) => (
                  <span
                    key={key}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-semibold",
                      recommendationTone(key),
                    )}
                  >
                    {humanize(key)} · {count}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyNote>No assessments in this cycle yet.</EmptyNote>
      )}
    </DashboardCard>
  );
}

export function TasksCard({ data }: { data: TaskPerformance }) {
  const open = Math.max(data.totalGoals - data.completedGoals - data.overdueGoals, 0);
  const segments: Segment[] = [
    { label: "Completed", value: data.completedGoals, color: DONE },
    { label: "Overdue", value: data.overdueGoals, color: LATE },
    { label: "Open", value: open, color: IN_FLIGHT },
  ];
  const completion = data.totalGoals
    ? Math.round((data.completedGoals / data.totalGoals) * 100)
    : 0;

  return (
    <DashboardCard
      title="Tasks"
      description="Due in this cycle"
      action={<CardLink href="/dashboard/performance/goals">View all</CardLink>}
    >
      {data.totalGoals > 0 ? (
        <>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Figure value={`${completion}%`} label="Completed" />
            <Figure value={String(data.totalGoals)} label="Tasks" divided />
          </div>
          <SegmentedBar label="Task status" segments={segments} />
          <SegmentLegend segments={segments} />
          {data.overdueGoals > 0 ? (
            <p className="flex items-center gap-2 border-t border-[#EEF1F3] pt-4 text-[13px] font-medium text-danger-ink">
              <AlertCircleIcon className="size-4 shrink-0" strokeWidth={2} />
              {data.overdueGoals} {data.overdueGoals === 1 ? "task needs" : "tasks need"} attention
            </p>
          ) : null}
        </>
      ) : (
        <EmptyNote>No tasks in this cycle yet.</EmptyNote>
      )}
    </DashboardCard>
  );
}

export function FeedbackCard({
  data,
  className,
}: {
  data: FeedbackActivity;
  className?: string;
}) {
  const rows = [
    { label: "Peer", value: data.peerCount },
    { label: "Manager", value: data.managerCount },
    { label: "Self", value: data.selfCount },
  ];
  const total = rows.reduce((sum, r) => sum + r.value, 0);
  const max = Math.max(...rows.map((r) => r.value), 1);

  return (
    <DashboardCard
      title="Feedback"
      description="This cycle"
      action={<CardLink href="/dashboard/performance/feedback">View all</CardLink>}
      className={className}
    >
      {total > 0 ? (
        <>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <Figure value={String(total)} label="Total given" />
            <Figure
              value={oneDecimal(Number(data.avgPerEmployee || 0))}
              label="Per person"
              divided
            />
          </div>
          <ul className="flex flex-col gap-3.5">
            {rows.map((row) => (
              <li key={row.label} className="flex flex-col gap-1.5 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-ink-2">{row.label}</span>
                  <span className="font-semibold tabular-nums text-ink">{row.value}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#EDF0F2]">
                  <div
                    className="h-2 rounded-full"
                    style={{
                      width: `${(row.value / max) * 100}%`,
                      backgroundColor: FEEDBACK_BAR,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="border-t border-[#EEF1F3] pt-4 text-[13px] text-ink-3">
            {Math.round((data.anonymityRate || 0) * 100)}% shared anonymously
          </p>
        </>
      ) : (
        <EmptyNote>No feedback has been shared yet.</EmptyNote>
      )}
    </DashboardCard>
  );
}

export function TopPerformerCard({
  employees,
  className,
}: {
  employees: TopEmployee[];
  className?: string;
}) {
  const [employee, ...others] = employees;
  const roleLine = [employee?.jobRoleName, employee?.departmentName]
    .filter(Boolean)
    .join(" · ");
  const recommendation = employee?.promotionRecommendation;

  return (
    <DashboardCard
      title="Top performer"
      description="Highest score this cycle"
      action={
        employee ? (
          <CardLink href={`/dashboard/employees/${employee.employeeId}`}>View profile</CardLink>
        ) : undefined
      }
      className={className}
    >
      {employee ? (
        <div className="flex flex-1 flex-col justify-between gap-6">
          <div className="flex items-center gap-3.5">
            <PersonAvatar name={employee.employeeName} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-[15.5px] font-semibold text-ink">
                {employee.employeeName}
              </p>
              {roleLine ? (
                <p className="truncate text-[13px] text-ink-3">{roleLine}</p>
              ) : null}
            </div>
          </div>
          <div className="flex items-end justify-between gap-3">
            <Figure value={String(employee.finalScore)} label="Final score" />
            {recommendation ? (
              <div className="flex flex-col items-end gap-1.5">
                <span
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-semibold",
                    recommendationTone(recommendation),
                  )}
                >
                  {humanize(recommendation)}
                </span>
                <span className="text-[13px] text-ink-3">Recommendation</span>
              </div>
            ) : null}
          </div>
          {others.length > 0 ? (
            <ol className="flex flex-col border-t border-[#EEF1F3] pt-1">
              {others.map((person, index) => (
                <li key={person.employeeId} className="flex items-center gap-3 py-2 text-sm">
                  <span className="w-4 shrink-0 text-[13px] tabular-nums text-ink-3">
                    {index + 2}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">
                    {person.employeeName}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-ink">
                    {person.finalScore}
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center">
          <EmptyNote>Appears once assessments are scored.</EmptyNote>
        </div>
      )}
    </DashboardCard>
  );
}
