"use client";

import Link from "next/link";

import { FILTER_LABELS, useModeratesFeed, type FeedFilter } from "@/features/feed/api";
import { GiveShoutoutButton } from "@/features/feed/ui/give-shoutout-dialog";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { FilterPills } from "@/shared/ui/filter-pills";
import { PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { useAnnouncementsList } from "../hooks/use-announcements-list";
import AnnouncementCard from "./announcement-card";

const FILTERS: FeedFilter[] = ["all", "news", "shoutouts", "celebrations"];

const EMPTY: Record<FeedFilter, { title: string; note: string }> = {
  all: { title: "Nothing posted yet", note: "News, shoutouts and celebrations will show here." },
  news: { title: "No news yet", note: "Share news, policy updates and events with your team." },
  shoutouts: { title: "No shoutouts yet", note: "Thank a colleague for something they did, in front of everyone." },
  celebrations: {
    title: "No celebrations yet",
    note: "Birthdays, work anniversaries and welcomes are posted here on the day.",
  },
};

/**
 * The company feed: HR's news, shoutouts between colleagues, and the
 * birthdays, anniversaries and welcomes Centa posts on the day.
 */
export function AnnouncementsListView({
  selfService = false,
  initialFilter = "all",
}: {
  selfService?: boolean;
  /** Shoutouts and Celebrations open the feed already filtered. */
  initialFilter?: FeedFilter;
}) {
  const moderates = useModeratesFeed();
  const {
    announcements,
    filter,
    setFilter,
    isPending,
    failed,
    retry,
    hasMore,
    loadMore,
    isLoadingMore,
  } = useAnnouncementsList(initialFilter);
  const basePath = selfService ? "/ess/announcement" : "/dashboard/announcement";
  const empty = EMPTY[filter];

  return (
    <>
      <PageHeader title="Feed">
        <GiveShoutoutButton />
        {moderates && !selfService ? (
          <Button asChild>
            <Link href="/dashboard/announcement/create">
              <PlusIcon />
              New announcement
            </Link>
          </Button>
        ) : null}
      </PageHeader>

      <FilterPills
        label="Show"
        value={filter}
        onChange={setFilter}
        options={FILTERS.map((value) => ({ value, label: FILTER_LABELS[value] }))}
      />

      {isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
          <Skeleton className="h-[240px] rounded-[20px] lg:col-span-2" />
          <Skeleton className="h-[240px] rounded-[20px]" />
          <Skeleton className="h-[240px] rounded-[20px]" />
        </div>
      ) : failed ? (
        <LoadError message="The feed didn’t load." onRetry={() => retry()} />
      ) : announcements.length === 0 ? (
        <DashboardCard title={empty.title}>
          <EmptyNote>{empty.note}</EmptyNote>
        </DashboardCard>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
            {announcements.map((announcement, index) => (
              <AnnouncementCard
                key={announcement.id}
                announcement={announcement}
                featured={index === 0}
                basePath={basePath}
              />
            ))}
          </div>
          {hasMore ? (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => loadMore()} isLoading={isLoadingMore}>
                Show older posts
              </Button>
            </div>
          ) : null}
        </>
      )}
    </>
  );
}
