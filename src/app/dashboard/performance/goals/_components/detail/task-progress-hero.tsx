import { format } from "date-fns";

import { cn } from "@/lib/utils";
import { BrandRing } from "@/shared/ui/brand-ring";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

import {
  PANEL_CLASS,
  PanelBar,
  days,
  formatPeriod,
  periodCountdown,
  periodTiming,
} from "@/shared/ui/panel-meter";
import { isTaskClosed, type TaskDetail } from "./types";

/** Deep-teal summary: how far along the task is and how long is left. */
export function TaskProgressHero({ task }: { task: TaskDetail }) {
  const latest = task.updates?.[0];
  const progress = Math.min(Math.max(latest?.progress ?? 0, 0), 100);
  const timing = periodTiming(task.startDate, task.dueDate);
  const overdue = !!timing && timing.daysLeft < 0 && !isTaskClosed(task.status);

  return (
    <section aria-label="Task progress" className={cn(PANEL_CLASS, "min-h-[240px] gap-7")}>
      <BrandRing className="-bottom-[170px] -right-24 size-80 max-md:hidden" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-panel-ink">{task.team ? "Team progress" : "Progress"}</span>
          <span className="font-display text-[44px] font-semibold leading-none tracking-[-0.03em] text-cream sm:text-[56px]">
            {progress}%
          </span>
        </div>
        <StatusBadge status={task.status as StatusBadgeProps["status"]} />
      </div>

      <div className="relative flex max-w-[620px] flex-col gap-4">
        <PanelBar label="Task progress" percent={progress} />

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {timing ? (
            <>
              <span className="text-sm text-panel-ink">
                {formatPeriod(timing.start, timing.end)}
              </span>
              <span className="rounded-full bg-white/12 px-3 py-1.5 text-[13px] font-semibold text-cream">
                {overdue
                  ? `Overdue by ${days(-timing.daysLeft)}`
                  : periodCountdown(timing.untilStart, timing.daysLeft)}
              </span>
            </>
          ) : null}
          {latest ? (
            <span className="text-sm text-panel-ink">
              Last updated {format(new Date(latest.createdAt), "d MMM")} by{" "}
              {latest.createdByName}
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}
