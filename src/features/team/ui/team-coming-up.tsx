"use client";

import { format, parseISO } from "date-fns";

import { Avatars } from "@/shared/ui/avatars";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { ClockIcon, GiftIcon, StarIcon, type IconComponent } from "@/shared/ui/icons";

import type { ComingUp } from "../types";

const ICONS: Record<ComingUp["kind"], IconComponent> = {
  probation: ClockIcon,
  birthday: GiftIcon,
  anniversary: StarIcon,
};

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function describe(item: ComingUp) {
  const on = format(parseISO(item.date), "d MMM");
  switch (item.kind) {
    case "probation":
      if (item.inDays < 0) return `Probation ended ${plural(-item.inDays, "day")} ago`;
      return item.inDays === 0 ? "Probation ends today" : `Probation ends in ${plural(item.inDays, "day")}`;
    case "birthday":
      return item.inDays === 0 ? "Birthday today" : `Birthday on ${on}`;
    case "anniversary":
      return item.inDays === 0 ? `${plural(item.years ?? 1, "year")} today` : `${plural(item.years ?? 1, "year")} on ${on}`;
  }
}

function ProbationAction({ item, onRecommend }: { item: ComingUp; onRecommend: (item: ComingUp) => void }) {
  if (item.probationReview?.status === "awaiting_hr") {
    return <span className="shrink-0 text-[12.5px] font-semibold text-ink-3">With HR</span>;
  }
  if (!item.canRecommend) return null;
  return (
    <Button size="sm" variant="outline" onClick={() => onRecommend(item)}>
      Recommend
    </Button>
  );
}

/** Probation ends, birthdays and work anniversaries in the next 30 days. */
export function TeamComingUp({ items, onRecommend }: { items: ComingUp[]; onRecommend: (item: ComingUp) => void }) {
  return (
    <DashboardCard title="Coming up" description="The next 30 days">
      {items.length === 0 ? (
        <EmptyNote>Nothing coming up.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {items.slice(0, 10).map((item) => {
            const Icon = ICONS[item.kind];
            return (
              <li key={`${item.kind}-${item.employeeId}`} className="flex items-center gap-3">
                <Avatars name={item.name} src={item.avatarUrl ?? undefined} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold capitalize text-ink">{item.name}</p>
                  <p className="flex items-center gap-1.5 text-[13px] text-ink-3">
                    <Icon aria-hidden className="size-3.5 shrink-0" />
                    <span className="truncate">{describe(item)}</span>
                  </p>
                  {item.probationReview?.status === "sent_back" && item.probationReview.decisionNote ? (
                    <p className="mt-0.5 text-[12.5px] text-ink-3">HR: {item.probationReview.decisionNote}</p>
                  ) : null}
                </div>
                {item.kind === "probation" ? <ProbationAction item={item} onRecommend={onRecommend} /> : null}
              </li>
            );
          })}
        </ul>
      )}
    </DashboardCard>
  );
}
