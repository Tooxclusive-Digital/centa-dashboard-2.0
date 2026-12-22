"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import type { Announcement, FeedKind } from "@/features/announcements/types/announcements.types";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

export type FeedFilter = "all" | "news" | "shoutouts" | "celebrations";

/** The `kind` each filter asks the server for. */
export const FILTER_KINDS: Record<FeedFilter, string | undefined> = {
  all: undefined,
  news: "announcement",
  shoutouts: "shoutout",
  celebrations: "birthday,anniversary,welcome",
};

export const FILTER_LABELS: Record<FeedFilter, string> = {
  all: "All",
  news: "News",
  shoutouts: "Shoutouts",
  celebrations: "Celebrations",
};

export const KIND_LABELS: Record<FeedKind, string> = {
  announcement: "News",
  shoutout: "Shoutout",
  birthday: "Birthday",
  anniversary: "Work anniversary",
  welcome: "Welcome",
};

export const kindOf = (post: { kind?: FeedKind }): FeedKind => post.kind ?? "announcement";

export const isCelebration = (kind: FeedKind) =>
  kind === "birthday" || kind === "anniversary" || kind === "welcome";

export type FeedSettings = {
  birthdays: boolean;
  anniversaries: boolean;
  welcomes: boolean;
  shoutouts: boolean;
};

export type CompanyValue = {
  id: string;
  name: string;
  description: string | null;
  sortOrder: number;
};

export type ShoutoutSummary = {
  total: number;
  byValue: { id: string; name: string; count: number }[];
  recent: Announcement[];
};

/** Query keys refreshed after a post, shoutout or removal. */
export const FEED_REFETCH = "announcement announcement-detail shoutouts";

function useAuthed() {
  const { data: session } = useSession();
  return Boolean(session?.backendTokens?.accessToken);
}

/** The signed-in user's permission keys. */
export function usePermissions() {
  const { data: session } = useSession();
  return (session?.permissions ?? []) as string[];
}

export function useFeedSettings() {
  const axios = useAxiosAuth();
  const enabled = useAuthed();
  return useQuery<FeedSettings>({
    queryKey: ["feed-settings"],
    enabled,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => (await axios.get("/api/feed/settings")).data.data,
  });
}

export function useCompanyValues() {
  const axios = useAxiosAuth();
  const enabled = useAuthed();
  return useQuery<CompanyValue[]>({
    queryKey: ["company-values"],
    enabled,
    queryFn: async () => (await axios.get("/api/feed/values")).data.data,
  });
}

/**
 * A shoutout from someone you've blocked. News and celebrations are the
 * company's, so those always show.
 */
export function fromBlocked(post: Announcement, blockedIds: Set<string>) {
  return kindOf(post) === "shoutout" && Boolean(post.createdById && blockedIds.has(post.createdById));
}

/** Whether this person can thank a colleague in the feed right now. */
export function useCanShoutout() {
  const permissions = usePermissions();
  const { data } = useFeedSettings();
  return permissions.includes("announcements.shoutout") && data?.shoutouts !== false;
}

/** Removes any post or comment, and edits HR's posts. */
export function useModeratesFeed() {
  return usePermissions().includes("announcements.manage");
}

/** Changes the feed's switches and values: HR, admins and super admins. */
export function useRunsFeed() {
  const permissions = usePermissions();
  return permissions.includes("announcements.manage") && permissions.includes("company.manage");
}

/** The newest posts this person may see, for a Home card. */
export function useLatestPosts(limit: number) {
  const axios = useAxiosAuth();
  const enabled = useAuthed();
  return useQuery<Announcement[]>({
    queryKey: ["announcement", "latest", limit],
    enabled,
    queryFn: async () => (await axios.get("/api/announcement", { params: { limit } })).data.data,
  });
}

export function useShoutoutsFor(employeeId: string | undefined) {
  const axios = useAxiosAuth();
  const enabled = useAuthed() && Boolean(employeeId);
  return useQuery<ShoutoutSummary>({
    queryKey: ["shoutouts", employeeId],
    enabled,
    queryFn: async () => (await axios.get(`/api/feed/shoutouts/employee/${employeeId}`)).data.data,
  });
}
