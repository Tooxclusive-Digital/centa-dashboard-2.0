"use client";

import Link from "next/link";
import { format, isToday, isTomorrow, isValid, parseISO } from "date-fns";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";

import { Avatars } from "@/shared/ui/avatars";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { ClockIcon, GiftIcon, StarIcon, UsersIcon, type IconComponent } from "@/shared/ui/icons";

import type { ComingUp } from "../types";

const ICONS: Record<ComingUp["kind"], IconComponent> = {
  probation: ClockIcon,
  birthday: GiftIcon,
  anniversary: StarIcon,
  one_on_one: UsersIcon,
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
    case "one_on_one": {
      const at = item.at ? parseISO(item.at) : null;
      if (!at || !isValid(at)) return `One-to-one on ${on}`;
      const time = format(at, "HH:mm");
      if (isToday(at)) return `One-to-one today at ${time}`;
      if (isTomorrow(at)) return `One-to-one tomorrow at ${time}`;
      return `One-to-one on ${format(at, "EEE d MMM")} at ${time}`;
    }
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

/** Probation ends, birthdays, work anniversaries and your one-to-ones in the next 30 days. */
export function TeamComingUp({
  items,
  onRecommend,
  meetingHref,
}: {
  items: ComingUp[];
  onRecommend: (item: ComingUp) => void;
  /** Where a one-to-one opens. */
  meetingHref: (meetingId: string) => string;
}) {
  return (
    <DashboardCard title="Coming up" description="The next 30 days">
      {items.length === 0 ? (
        <EmptyNote>Nothing coming up.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {items.slice(0, 10).map((item) => {
            const Icon = ICONS[item.kind];
            return (
              <li
                key={`${item.kind}-${item.employeeId}-${item.meetingId ?? ""}`}
                className="relative flex items-center gap-3"
              >
                <Avatars name={item.name} src={item.avatarUrl ?? undefined} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold capitalize text-ink">
                    {item.kind === "one_on_one" && item.meetingId ? (
                      // The whole row opens the meeting.
                      <Link
                        href={meetingHref(item.meetingId)}
                        className={cn("rounded-sm no-underline after:absolute after:inset-0 hover:text-primary", focusRing)}
                      >
                        {item.name}
                      </Link>
                    ) : (
                      item.name
                    )}
                  </p>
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
