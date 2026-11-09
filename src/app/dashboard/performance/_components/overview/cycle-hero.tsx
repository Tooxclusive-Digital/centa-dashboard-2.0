"use client";

import { useState } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { BrandRing } from "@/shared/ui/brand-ring";
import { Button } from "@/shared/ui/button";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";
import { ArrowRightIcon, PencilIcon, PlusIcon, TrashIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";

import CreateCycleModal from "../CreateCycleModal";
import {
  PANEL_CLASS,
  PANEL_LINK_CLASS,
  PanelMeter,
  formatPeriod,
  periodCountdown,
  periodTiming,
} from "@/shared/ui/panel-meter";
import type { AssessmentActivity, OverviewCycle } from "./types";

/** Submissions this many points behind the calendar count as running late. */
const PACE_TOLERANCE = 10;

function paceNote(timePercent: number, submitted: number, total: number) {
  if (total === 0) return "No assessments have been created for this cycle yet.";
  const outstanding = total - submitted;
  if (outstanding <= 0) return "Every assessment is in.";

  const remaining = `${outstanding} ${outstanding === 1 ? "assessment" : "assessments"} still to submit`;
  const late = (submitted / total) * 100 + PACE_TOLERANCE < timePercent;
  return late ? `Running behind, with ${remaining}.` : `On pace, with ${remaining}.`;
}

/** The active cycle: how much time has gone against how much work is in. */
export function CycleHero({
  cycle,
  assessments,
  className,
}: {
  cycle: OverviewCycle;
  assessments: AssessmentActivity;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);

  const timing = periodTiming(cycle.startDate, cycle.endDate);
  const { submitted, total } = assessments;
  const submittedPercent = total ? Math.round((submitted / total) * 100) : 0;

  return (
    <section aria-label="Current cycle" className={cn(PANEL_CLASS, "gap-7", className)}>
      <BrandRing className="-bottom-[170px] -right-24 size-80 max-md:hidden" />

      <div className="relative flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-panel-ink">Current cycle</span>
          <RowActions
            label="Cycle actions"
            triggerClassName="text-panel-ink hover:bg-white/12 hover:text-cream data-[state=open]:bg-white/12 data-[state=open]:text-cream focus-visible:outline-white/60"
            actions={[
              { label: "Edit cycle", icon: PencilIcon, onSelect: () => setEditing(true) },
              {
                label: "Delete cycle",
                icon: TrashIcon,
                destructive: true,
                host: <DeleteIconDialog itemId={cycle.id} type="cycle" />,
              },
            ]}
          />
        </div>

        <h2 className="break-words font-display text-[28px] font-semibold leading-[1.08] tracking-[-0.025em] text-cream sm:text-[38px]">
          {cycle.name}
        </h2>

        {timing ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-sm text-panel-ink">
              {formatPeriod(timing.start, timing.end)}
            </span>
            <span className="rounded-full bg-white/12 px-3 py-1.5 text-[13px] font-semibold text-cream">
              {periodCountdown(timing.untilStart, timing.daysLeft)}
            </span>
          </div>
        ) : null}
      </div>

      <div className="relative flex max-w-[620px] flex-col gap-4">
        <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
          {timing ? (
            <PanelMeter
              label="Time gone"
              value={`${timing.percent}%`}
              percent={timing.percent}
              barClassName="bg-cream/70"
            />
          ) : null}
          <PanelMeter
            label="Assessments in"
            value={`${submitted} of ${total}`}
            percent={submittedPercent}
            barClassName="bg-coral"
          />
        </div>
        {timing ? (
          <p className="text-sm text-panel-ink">
            {paceNote(timing.percent, submitted, total)}
          </p>
        ) : null}
      </div>

      <Link href={`/dashboard/performance/reviews/${cycle.id}`} className={PANEL_LINK_CLASS}>
        Open cycle
        <ArrowRightIcon className="size-4" strokeWidth={2} />
      </Link>

      <CreateCycleModal open={editing} setOpen={setEditing} initialData={cycle} />
    </section>
  );
}

/** Shown instead of the whole report while no cycle is active. */
export function NoCycleHero({ onCreate }: { onCreate: () => void }) {
  return (
    <section aria-label="No active cycle" className={cn(PANEL_CLASS, "min-h-[280px] gap-6")}>
      <BrandRing className="-bottom-[170px] -right-24 size-80 max-md:hidden" />

      <div className="relative flex max-w-[560px] flex-col gap-3">
        <span className="text-sm font-medium text-panel-ink">Current cycle</span>
        <h2 className="font-display text-[28px] font-semibold leading-[1.08] tracking-[-0.025em] text-cream sm:text-[38px]">
          No active cycle
        </h2>
        <p className="text-[15px] leading-relaxed text-panel-ink">
          Assessments, tasks and feedback show up here once a performance cycle is running.
        </p>
      </div>

      <div className="relative flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button
          onClick={onCreate}
          className={cn("bg-cream text-panel shadow-none hover:bg-white", focusRingOnPanel)}
        >
          <PlusIcon />
          Create cycle
        </Button>
        <Link href="/dashboard/performance/checklist" className={PANEL_LINK_CLASS}>
          Open setup checklist
          <ArrowRightIcon className="size-4" strokeWidth={2} />
        </Link>
      </div>
    </section>
  );
}
