import Link from "next/link";
import { format, isValid, parseISO } from "date-fns";

import { cn } from "@/lib/utils";
import { Avatars } from "@/shared/ui/avatars";
import { CardLink, DashboardCard } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

import { DetailRow, formatDay } from "../../../_components/detail-row";
import { isTaskClosed, type TaskDetail, type TaskTeam } from "./types";

export function TaskDetailsCard({
  task,
  selfService,
}: {
  task: TaskDetail;
  selfService?: boolean;
}) {
  const dueDate = task.dueDate ? parseISO(task.dueDate) : null;
  const overdue =
    !!dueDate && isValid(dueDate) && dueDate < new Date() && !isTaskClosed(task.status);

  return (
    <DashboardCard title="Details">
      <dl className="flex flex-col">
        <DetailRow label="Status">
          <StatusBadge status={task.status as StatusBadgeProps["status"]} />
        </DetailRow>
        <DetailRow label="Cycle">
          {selfService ? (
            task.cycleName
          ) : (
            <Link
              href={`/dashboard/performance/reviews/${task.cycleId}`}
              className={cn(
                "rounded-sm text-primary underline-offset-[3px] hover:text-primary-hover hover:underline",
                focusRing,
              )}
            >
              {task.cycleName}
            </Link>
          )}
        </DetailRow>
        <DetailRow label="Weight">{task.weight != null ? `${task.weight}%` : "–"}</DetailRow>
        <DetailRow label="Start date">{formatDay(task.startDate)}</DetailRow>
        <DetailRow label="Due date">
          <span className={cn(overdue && "text-danger-ink")}>{formatDay(task.dueDate)}</span>
        </DetailRow>
        {task.isRecurring ? <DetailRow label="Repeats">Yes</DetailRow> : null}
      </dl>
    </DashboardCard>
  );
}

export function TaskOwnerCard({
  task,
  selfService,
}: {
  task: TaskDetail;
  selfService?: boolean;
}) {
  return (
    <DashboardCard
      title="Assigned to"
      action={
        selfService ? undefined : (
          <CardLink href={`/dashboard/employees/${task.employeeId}`}>View profile</CardLink>
        )
      }
    >
      <div className="flex items-center gap-3.5">
        <Avatars name={task.employee} src={task.avatarUrl} size="lg" />
        <p className="min-w-0 truncate text-[15.5px] font-semibold text-ink">
          {task.employee}
        </p>
      </div>
      <dl className="flex flex-col">
        <DetailRow label="Department">{task.departmentName || "–"}</DetailRow>
        <DetailRow label="Office">{task.office || "–"}</DetailRow>
        <DetailRow label="Manager">{task.manager?.trim() || "–"}</DetailRow>
      </dl>
    </DashboardCard>
  );
}

/** Who shares a team task. Progress and comments are the same for all of them. */
export function TaskTeamCard({ team }: { team: TaskTeam }) {
  return (
    <DashboardCard title={team.name ?? "Team"} description="Everyone on this task sees the same progress and comments.">
      <ul className="flex flex-col gap-3">
        {team.members.map((member) => (
          <li key={member.employeeId} className="flex items-center gap-3">
            <Avatars name={member.name} src={member.avatarUrl ?? undefined} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold capitalize text-ink">{member.name}</p>
              {member.jobRole ? <p className="truncate text-[12.5px] text-ink-3">{member.jobRole}</p> : null}
            </div>
          </li>
        ))}
      </ul>
    </DashboardCard>
  );
}
