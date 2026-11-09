"use client";

import Link from "next/link";

import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { FilterPills } from "@/shared/ui/filter-pills";
import { PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { useAnnouncementsList } from "../hooks/use-announcements-list";
import AnnouncementCard from "./announcement-card";

export function AnnouncementsListView() {
  const {
    announcements,
    categories,
    selectedCategory,
    setSelectedCategory,
    isPending,
    failed,
    retry,
    hasMore,
    loadMore,
    isLoadingMore,
  } = useAnnouncementsList();

  return (
    <>
      <PageHeader title="Announcements" description="News and updates for your company.">
        <Button asChild>
          <Link href="/dashboard/announcement/create">
            <PlusIcon />
            New announcement
          </Link>
        </Button>
      </PageHeader>

      {isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
          <Skeleton className="h-[240px] rounded-[20px] lg:col-span-2" />
          <Skeleton className="h-[240px] rounded-[20px]" />
          <Skeleton className="h-[240px] rounded-[20px]" />
        </div>
      ) : failed ? (
        <LoadError message="Announcements didn’t load." onRetry={() => retry()} />
      ) : announcements.length === 0 ? (
        <DashboardCard title="Nothing posted yet">
          <EmptyNote>Share news, policy updates and events with your team.</EmptyNote>
        </DashboardCard>
      ) : (
        <>
          {categories.length > 1 ? (
            <FilterPills
              label="Filter by category"
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={[
                { value: "all", label: "All" },
                ...categories.map((category) => ({ value: category.id, label: category.name })),
              ]}
            />
          ) : null}
          <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
            {announcements.map((announcement, index) => (
              <AnnouncementCard
                key={announcement.id}
                announcement={announcement}
                featured={index === 0}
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
