"use client";

import { useState } from "react";
import { differenceInSeconds } from "date-fns";

import { clockTime, hoursAndMinutes, stopwatch } from "@/features/home/ess/ui/clock-card";
import { useClock } from "@/features/home/ess/ui/use-clock";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { ClockIcon } from "@/shared/ui/icons";

/**
 * Your clock, small enough to sit beside the greeting: whether you're in,
 * for how long, and the button to clock in or out.
 */
export function ClockControl() {
  const { ready, phase, clockIn, clockOut, now, busy, startWork, finishWork } = useClock();
  const [confirming, setConfirming] = useState(false);

  if (!ready) return <Skeleton className="h-11 w-full rounded-xl sm:w-64" />;

  const label =
    phase === "idle"
      ? "Not clocked in"
      : phase === "running"
        ? `In since ${clockTime(clockIn)}`
        : `Worked ${hoursAndMinutes(differenceInSeconds(clockOut as Date, clockIn as Date))} today`;

  return (
    <div
      role="group"
      aria-label="Your clock"
      className="flex h-11 w-full items-center justify-between gap-3 rounded-xl border-[1.5px] border-line bg-white pl-3.5 pr-1 sm:w-auto"
    >
      <span className="flex min-w-0 items-center gap-2 text-[14px] text-ink-2">
        {phase === "running" ? (
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-coral" />
        ) : (
          <ClockIcon className="size-[18px] text-ink-3" />
        )}
        <span className="truncate">{label}</span>
        {phase === "running" ? (
          <span role="timer" className="font-semibold tabular-nums text-ink">
            {stopwatch(differenceInSeconds(now, clockIn as Date))}
          </span>
        ) : null}
      </span>
      {phase === "idle" ? (
        <Button size="sm" onClick={startWork} disabled={busy} isLoading={busy}>
          Clock in
        </Button>
      ) : phase === "running" ? (
        <Button size="sm" variant="outline" onClick={() => setConfirming(true)} disabled={busy} isLoading={busy}>
          Clock out
        </Button>
      ) : null}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Clock out now?"
        description="This ends your work session for today, and you can only clock in once a day."
        confirmLabel="Yes, clock out"
        destructive={false}
        onConfirm={finishWork}
      />
    </div>
  );
}
