"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

export type CalendarProvider = "google_calendar" | "microsoft_calendar";
export type CalendarFeature = "oneOnOnes" | "interviews" | "leave";
export type FeedKind = "whos_out" | "holidays" | "my_shifts";
export type SettingsKey = "calendar" | "slack" | "calendar_feeds" | "google_workspace";

/** A connection as the API shows it: never its tokens. */
export type Connection = {
  id: string;
  provider: string;
  accountLabel: string | null;
  status: "active" | "needs_reconnect";
  lastError: string | null;
  lastErrorAt: string | null;
  lastSyncedAt: string | null;
  connectedAt: string;
};

export type IntegrationSettings = {
  calendar: {
    enabled: boolean;
    providers: Record<CalendarProvider, boolean>;
    features: Record<CalendarFeature, boolean>;
  };
  slack: {
    channelId: string | null;
    channelName: string | null;
    announcements: boolean;
    whosOutDaily: boolean;
    directMessages: boolean;
  };
  calendar_feeds: { enabled: boolean; kinds: Record<FeedKind, boolean> };
  google_workspace: {
    domain: string | null;
    verifiedAt: string | null;
    outOfOffice: boolean;
  };
};

export type IntegrationsCatalog = {
  settings: IntegrationSettings;
  /** From the API's live permissions: a session signed in earlier may lack the key. */
  canManage?: boolean;
  /** Shown as "Coming soon" and switched off (e.g. Google, while its review is pending). */
  comingSoon?: string[];
  /** What this server has been set up to offer. */
  available: Record<
    CalendarProvider | "slack" | "salescenta" | "google_workspace" | "calendar_feeds",
    boolean
  >;
  people: Record<CalendarProvider, { connected: number; needsAttention: number }>;
  slack: Connection | null;
  /** The company's SalesCenta account, once connected. */
  salescenta?: Connection | null;
  workspace: { clientId: string; serviceAccount: string; scopes: string[] } | null;
};

export type FeedLink = {
  kind: FeedKind;
  name: string;
  url: string;
  webcalUrl: string;
  googleUrl: string;
  outlookUrl: string;
};

export type MyIntegrations = {
  calendars: {
    provider: CalendarProvider;
    name: string;
    available: boolean;
    comingSoon?: boolean;
    connection: Connection | null;
  }[];
  /** What connected calendars are used for; null when calendars are off. */
  features: Record<CalendarFeature, boolean> | null;
  feeds: FeedLink[];
  slack: { connected: boolean; directMessagesOn: boolean; mine: boolean };
};

export type Availability = {
  userId: string;
  employeeId: string | null;
  name: string;
  status: "free" | "busy" | "unknown";
  busy: { start: string; end: string }[];
};

export const CATALOG_KEY = ["integrations"] as const;
export const MINE_KEY = ["integrations", "me"] as const;

function useSignedIn() {
  const { data: session } = useSession();
  return Boolean(session?.backendTokens?.accessToken);
}

/** Settings > Integrations: what the company has set up. */
export function useIntegrationsCatalog(enabled = true) {
  const axios = useAxiosAuth();
  const signedIn = useSignedIn();
  return useQuery<IntegrationsCatalog>({
    queryKey: CATALOG_KEY,
    enabled: signedIn && enabled,
    queryFn: async () => (await axios.get("/api/integrations")).data.data,
  });
}

/** This person's own calendars, feeds and Slack choice. */
export function useMyIntegrations() {
  const axios = useAxiosAuth();
  const signedIn = useSignedIn();
  return useQuery<MyIntegrations>({
    queryKey: MINE_KEY,
    enabled: signedIn,
    queryFn: async () => (await axios.get("/api/integrations/me")).data.data,
  });
}

/** Saves part of one integration's company settings, optimistically. */
export function useUpdateSettings<K extends SettingsKey>(key: K) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<IntegrationSettings[K]> | Record<string, unknown>) =>
      (await axios.patch(`/api/integrations/settings/${key}`, patch)).data.data as IntegrationSettings[K],
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: CATALOG_KEY });
      const previous = queryClient.getQueryData<IntegrationsCatalog>(CATALOG_KEY);
      if (previous) {
        const current = previous.settings[key] as Record<string, unknown>;
        const next = { ...current } as Record<string, unknown>;
        for (const [field, value] of Object.entries(patch)) {
          next[field] =
            value && typeof value === "object" && !Array.isArray(value)
              ? { ...(current[field] as object), ...(value as object) }
              : value;
        }
        queryClient.setQueryData<IntegrationsCatalog>(CATALOG_KEY, {
          ...previous,
          settings: { ...previous.settings, [key]: next },
        });
      }
      return { previous };
    },
    onError: (error, _patch, context) => {
      if (context?.previous) queryClient.setQueryData(CATALOG_KEY, context.previous);
      toast.error(extractErrorMessage(error));
    },
    onSuccess: (saved) => {
      queryClient.setQueryData<IntegrationsCatalog>(CATALOG_KEY, (old) =>
        old ? { ...old, settings: { ...old.settings, [key]: saved } } : old,
      );
      void queryClient.invalidateQueries({ queryKey: MINE_KEY });
    },
  });
}

/** Asks the API for the provider's sign-in page, and where to come back to. */
export function useConnectUrl() {
  const axios = useAxiosAuth();
  return async (target: CalendarProvider | "slack" | "salescenta", returnTo: string) => {
    const path =
      target === "slack" || target === "salescenta"
        ? `/api/integrations/${target}/connect`
        : `/api/integrations/calendar/${target}/connect`;
    const res = await axios.get(path, { params: { returnTo } });
    return res.data.data.url as string;
  };
}

export function useDisconnectCalendar() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (provider: CalendarProvider) => axios.delete(`/api/integrations/calendar/${provider}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["integrations"] });
      toast.success("Calendar disconnected");
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  });
}

export function useSlackChannels(enabled: boolean) {
  const axios = useAxiosAuth();
  const signedIn = useSignedIn();
  return useQuery<{ id: string; name: string; isPrivate: boolean }[]>({
    queryKey: ["integrations", "slack", "channels"],
    enabled: signedIn && enabled,
    staleTime: 60_000,
    queryFn: async () => (await axios.get("/api/integrations/slack/channels")).data.data,
  });
}

/** A small action that reports its result as a toast. */
function useAction<T = void>(run: (arg: T) => Promise<unknown>, success: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["integrations"] });
      toast.success(success);
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  });
}

export function useSlackTest() {
  const axios = useAxiosAuth();
  return useAction(() => axios.post("/api/integrations/slack/test"), "Test message sent");
}

export function useDisconnectSlack() {
  const axios = useAxiosAuth();
  return useAction(() => axios.delete("/api/integrations/slack"), "Slack disconnected");
}

export function useVerifyWorkspace() {
  const axios = useAxiosAuth();
  return useAction(
    () => axios.post("/api/integrations/google-workspace/verify"),
    "Google Workspace verified",
  );
}

export function useResetFeed() {
  const axios = useAxiosAuth();
  return useAction(
    (kind: FeedKind) => axios.post(`/api/integrations/feeds/${kind}/reset`),
    "New link made. The old one has stopped working.",
  );
}

export function useSlackDirectMessages() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (on: boolean) =>
      (await axios.patch("/api/integrations/me/preferences", { slackDirectMessages: on })).data
        .data as MyIntegrations,
    onSuccess: (mine) => queryClient.setQueryData(MINE_KEY, mine),
    onError: (error) => toast.error(extractErrorMessage(error)),
  });
}

/**
 * Busy or free, from people's connected calendars, for a time being
 * booked. Off until there's a time and someone to check.
 */
export function useAvailability(p: {
  userIds?: string[];
  employeeIds?: string[];
  start: Date | null;
  minutes: number;
}) {
  const axios = useAxiosAuth();
  const signedIn = useSignedIn();
  const userIds = [...(p.userIds ?? [])].sort();
  const employeeIds = [...(p.employeeIds ?? [])].sort();
  const start = p.start && !Number.isNaN(p.start.getTime()) ? p.start : null;
  const end = start ? new Date(start.getTime() + Math.max(p.minutes, 5) * 60_000) : null;
  return useQuery<Availability[]>({
    queryKey: ["integrations", "availability", userIds, employeeIds, start?.toISOString(), p.minutes],
    enabled: signedIn && Boolean(start) && userIds.length + employeeIds.length > 0,
    staleTime: 60_000,
    queryFn: async () =>
      (
        await axios.post("/api/integrations/calendar/availability", {
          userIds,
          employeeIds,
          start: start!.toISOString(),
          end: end!.toISOString(),
        })
      ).data.data,
  });
}
