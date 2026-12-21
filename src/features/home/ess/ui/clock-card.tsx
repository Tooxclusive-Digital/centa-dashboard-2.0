"use client";

import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { useState } from "react";
import { differenceInSeconds, format } from "date-fns";

import { HeroFigure } from "@/features/attendance/core/ui/day-hero";
import { cn } from "@/lib/utils";
import { BrandRing } from "@/shared/ui/brand-ring";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";
import { PANEL_CLASS } from "@/shared/ui/panel-meter";

import { useClock, type ClockPhase } from "./use-clock";

const STATUS: Record<ClockPhase, string> = {
  idle: "Not clocked in",
  running: "Clocked in",
  done: "Finished for today",
};

const pad = (n: number) => String(n).padStart(2, "0");

export function stopwatch(seconds: number) {
  const s = Math.max(seconds, 0);
  return `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export function hoursAndMinutes(seconds: number) {
  const minutes = Math.floor(Math.max(seconds, 0) / 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export const clockTime = (date: Date | null) => (date ? format(date, "h:mm a") : "–");

const heroButton = "h-12 w-full px-7 text-[15px] shadow-none @md:w-auto";

/**
 * Today's clock: the main thing an employee opens the app to do. It sizes itself
 * to its column (@md), so it fits beside the feed as well as full width.
 */
export function ClockCard({ className }: { className?: string }) {
  const { ready, phase, clockIn, clockOut, now, busy, startWork, finishWork } = useClock();
  const [confirming, setConfirming] = useState(false);

  if (!ready) return <Skeleton className={cn("h-[300px] rounded-[20px]", className)} />;

  const big =
    phase === "idle"
      ? format(now, "h:mm a")
      : phase === "running"
        ? stopwatch(differenceInSeconds(now, clockIn as Date))
        : hoursAndMinutes(differenceInSeconds(clockOut as Date, clockIn as Date));

  const caption =
    phase === "idle"
      ? "Your location is checked when you clock in."
      : phase === "running"
        ? "Worked so far today"
        : "Worked today";

  return (
    <section aria-label="Clock in" className={cn(PANEL_CLASS, "@container min-h-[300px] gap-7", className)}>
      <BrandRing className="-bottom-[170px] -right-24 hidden size-80 @md:block" />

      <div className="relative flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-panel-ink">Today</span>
        <span className="flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-[13px] font-semibold text-cream">
          {phase === "running" ? (
            <span aria-hidden="true" className="size-1.5 rounded-full bg-coral" />
          ) : null}
          {STATUS[phase]}
        </span>
      </div>

      <div className="relative flex flex-col gap-2">
        <span
          role="timer"
          className="font-display text-[48px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-cream @md:text-[64px]"
        >
          {big}
        </span>
        <span className="text-[15px] text-panel-ink">{caption}</span>
      </div>

      <div className="relative flex flex-col gap-5 @md:flex-row @md:items-center @md:justify-between">
        <div className="grid grid-cols-2 gap-x-4 @md:flex @md:gap-x-8">
          <HeroFigure label="Clocked in" value={clockTime(clockIn)} />
          <HeroFigure label="Clocked out" value={clockTime(clockOut)} />
        </div>

        {phase === "idle" ? (
          <Button
            onClick={startWork}
            disabled={busy}
            isLoading={busy}
            className={cn(heroButton, "bg-cream text-panel hover:bg-white", focusRingOnPanel)}
          >
            Clock in
          </Button>
        ) : phase === "running" ? (
          <Button
            onClick={() => setConfirming(true)}
            disabled={busy}
            isLoading={busy}
            className={cn(heroButton, "bg-white/12 text-cream hover:bg-white/20", focusRingOnPanel)}
          >
            Clock out
          </Button>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Clock out now?"
        description="This ends your work session for today, and you can only clock in once a day."
        confirmLabel="Yes, clock out"
        destructive={false}
        onConfirm={finishWork}
      />
    </section>
  );
}
