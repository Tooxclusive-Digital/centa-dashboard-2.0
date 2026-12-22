"use client";

import { useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { useBlockedIds } from "@/features/chat/safety";
import { FILTER_KINDS, fromBlocked, type FeedFilter } from "@/features/feed/api";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

import type { Announcement } from "../../types/announcements.types";

const PAGE_SIZE = 20;

/**
 * The feed, a page at a time. The filter is applied by the server, so
 * "Shoutouts" pages through every shoutout rather than the loaded ones.
 */
export function useAnnouncementsList(initialFilter: FeedFilter = "all") {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [filter, setFilter] = useState<FeedFilter>(initialFilter);
  const kind = FILTER_KINDS[filter];

  const feed = useInfiniteQuery({
    queryKey: ["announcement", "feed", filter],
    enabled: Boolean(session?.backendTokens?.accessToken),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const res = await axios.get("/api/announcement", {
        params: { limit: PAGE_SIZE, offset: pageParam, ...(kind ? { kind } : {}) },
      });
      return res.data.data as Announcement[];
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
  });

  const blockedIds = useBlockedIds();
  const announcements = useMemo(
    () => (feed.data?.pages.flat() ?? []).filter((post) => !fromBlocked(post, blockedIds)),
    [blockedIds, feed.data],
  );

  return {
    announcements,
    filter,
    setFilter,
    isPending: feed.isPending,
    failed: !feed.isPending && !feed.data,
    retry: feed.refetch,
    hasMore: Boolean(feed.hasNextPage),
    loadMore: feed.fetchNextPage,
    isLoadingMore: feed.isFetchingNextPage,
  };
}
