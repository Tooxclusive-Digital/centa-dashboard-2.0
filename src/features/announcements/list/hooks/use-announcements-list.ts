"use client";

import { useMemo, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

import type { Announcement } from "../../types/announcements.types";

const PAGE_SIZE = 20;

export function useAnnouncementsList() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const feed = useInfiniteQuery({
    queryKey: ["announcement", "feed"],
    enabled: Boolean(session?.backendTokens?.accessToken),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const res = await axios.get("/api/announcement", {
        params: { limit: PAGE_SIZE, offset: pageParam },
      });
      return res.data.data as Announcement[];
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
  });

  const posts = useMemo(() => feed.data?.pages.flat() ?? [], [feed.data]);
  const [selected, setSelected] = useState("all");

  /** Only categories with posts to show, so a filter can never come up empty. */
  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const post of posts) {
      if (post.categoryId && post.category) seen.set(post.categoryId, post.category);
    }
    return Array.from(seen, ([id, name]) => ({ id, name }));
  }, [posts]);

  const selectedCategory = categories.some((c) => c.id === selected) ? selected : "all";

  const announcements = useMemo(
    () =>
      selectedCategory === "all"
        ? posts
        : posts.filter((post) => post.categoryId === selectedCategory),
    [posts, selectedCategory],
  );

  return {
    announcements,
    categories,
    selectedCategory,
    setSelectedCategory: setSelected,
    isPending: feed.isPending,
    failed: !feed.isPending && !feed.data,
    retry: feed.refetch,
    hasMore: Boolean(feed.hasNextPage),
    loadMore: feed.fetchNextPage,
    isLoadingMore: feed.isFetchingNextPage,
  };
}
