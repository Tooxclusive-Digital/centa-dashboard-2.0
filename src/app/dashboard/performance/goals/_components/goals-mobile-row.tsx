"use client";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import { kpiSummary } from "@/features/kpis/kpi";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileRow } from "@/shared/ui/mobile-row";
import { StatusBadge } from "@/shared/ui/status-badge";
import type { Goal } from "@/types/performance/goals.type";

/** Used by the employee's own task list. */
export function GoalsMobileRow({ row }: DataTableMobileRowProps<Goal>) {
  const goal = row.original;
  const progress = Math.min(Math.max(goal.progress ?? 0, 0), 100);

  return (
    <MobileRow
      title={goal.title}
      subtitle={
        goal.kpi ? `${kpiSummary(goal.kpi, true)}, due ${formatDay(goal.dueDate)}` : `Due ${formatDay(goal.dueDate)}`
      }
      trailing={<StatusBadge status={goal.status} />}
      href={goal.status === "archived" ? undefined : `/ess/performance/goals/${goal.id}`}
    >
      <span className="flex items-center gap-2.5">
        <span
          role="progressbar"
          aria-label={`${goal.title} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-fill"
        >
          <span
            className="block h-1.5 rounded-full bg-brand-core"
            style={{ width: `${progress}%` }}
          />
        </span>
        <span className="w-9 text-right text-[13px] font-semibold tabular-nums text-ink">
          {progress}%
        </span>
      </span>
    </MobileRow>
  );
}
