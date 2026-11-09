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
  "flex size-9 cursor-pointer items-center justify-center rounded-[10px] border border-[#E1E5E9] bg-white text-ink-2 transition-colors hover:bg-[#F3F5F7] hover:text-ink disabled:cursor-not-allowed disabled:opacity-40",
  focusRing,
);

export function AnnouncementsCard({
  announcements,
  loading,
  basePath = "/dashboard/announcement",
  canManage = true,
}: {
  announcements?: { id: string; title: string }[];
  loading: boolean;
  /** Where each announcement opens. */
  basePath?: string;
  /** Shows "View all" and the post prompt, which only exist on the dashboard. */
  canManage?: boolean;
}) {
  const items = announcements ?? [];
  const [index, setIndex] = useState(0);
  const current = items.length ? items[index % items.length] : null;

  return (
    <section
      aria-labelledby="home-announcements"
      className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 rounded-[20px] border border-line-soft bg-white px-6 py-[22px] max-sm:px-[18px]"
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
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-coral-soft text-coral-ink">
          <MegaphoneIcon className="size-[22px]" />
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
                "rounded-sm font-display text-xl font-semibold leading-[1.2] tracking-[-0.01em] text-ink no-underline hover:text-primary",
                focusRing,
              )}
            >
              {current.title}
            </Link>
          ) : (
            <>
              <span className="font-display text-xl font-semibold leading-[1.2] text-ink">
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
