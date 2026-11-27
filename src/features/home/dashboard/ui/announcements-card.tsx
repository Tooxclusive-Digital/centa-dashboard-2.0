"use client";

import { useState } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MegaphoneIcon,
} from "@/shared/ui/icons";

import { CardLink, Skeleton } from "@/shared/ui/dashboard-card";

const pagerButton = cn(
  "flex size-9 cursor-pointer items-center justify-center rounded-[10px] border border-border bg-white text-ink-2 transition-colors hover:bg-tint hover:text-ink disabled:cursor-not-allowed disabled:opacity-40",
  focusRing,
);

export function AnnouncementsCard({
  announcements,
  loading,
  basePath = "/dashboard/announcement",
  canManage = true,
  compact = false,
}: {
  announcements?: { id: string; title: string }[];
  loading: boolean;
  /** Where each announcement opens. */
  basePath?: string;
  /** Shows "View all" and the post prompt, which only exist on the dashboard. */
  canManage?: boolean;
  /** A shorter card, to share a column with another. */
  compact?: boolean;
}) {
  const items = announcements ?? [];
  const [index, setIndex] = useState(0);
  const current = items.length ? items[index % items.length] : null;

  return (
    <section
      aria-labelledby="home-announcements"
      className={cn(
        "flex min-w-0 flex-col rounded-[20px] border border-line-soft bg-white max-sm:px-[18px]",
        compact ? "gap-3 px-5 py-4" : "flex-[1_1_320px] gap-4 px-6 py-[22px]",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="home-announcements" className="text-base font-semibold text-ink">
          Announcements
        </h2>
        {items.length > 1 ? (
          <div className="flex items-center gap-1">
            <span className="mr-1.5 text-[13px] text-ink-3">
              {(index % items.length) + 1} of {items.length}
            </span>
            <button
              type="button"
              aria-label="Previous announcement"
              onClick={() => setIndex((i) => (i + items.length - 1) % items.length)}
              className={pagerButton}
            >
              <ChevronLeftIcon className="size-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              aria-label="Next announcement"
              onClick={() => setIndex((i) => (i + 1) % items.length)}
              className={pagerButton}
            >
              <ChevronRightIcon className="size-4" strokeWidth={2} />
            </button>
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 items-start gap-3.5">
        <div
          className={cn(
            "flex shrink-0 items-center justify-center rounded-xl bg-coral-soft text-coral-ink",
            compact ? "size-9" : "size-11",
          )}
        >
          <MegaphoneIcon className={compact ? "size-[18px]" : "size-[22px]"} />
        </div>
        <div aria-live="polite" className="flex min-w-0 flex-col gap-1.5">
          {loading ? (
            <>
              <Skeleton className="h-6 w-56" />
              <Skeleton className="h-4 w-32" />
            </>
          ) : current ? (
            <Link
              href={`${basePath}/${current.id}`}
              className={cn(
                "rounded-sm font-semibold text-ink no-underline hover:text-primary",
                compact
                  ? "line-clamp-2 text-[15px] leading-snug"
                  : "font-display text-xl leading-[1.2] tracking-[-0.01em]",
                focusRing,
              )}
            >
              {current.title}
            </Link>
          ) : (
            <>
              <span
                className={cn(
                  "font-semibold text-ink",
                  compact ? "text-[15px]" : "font-display text-xl leading-[1.2]",
                )}
              >
                Nothing new yet
              </span>
              <span className="text-[13px] text-ink-3">
                {canManage
                  ? "Share news, policy updates and events with your team."
                  : "Company news and updates will show up here."}
              </span>
            </>
          )}
        </div>
      </div>

      {canManage ? (
        <CardLink href={items.length ? basePath : `${basePath}/create`}>
          {items.length ? "View all announcements" : "Post an announcement"}
        </CardLink>
      ) : null}
    </section>
  );
}
