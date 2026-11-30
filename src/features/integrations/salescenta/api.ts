"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import type { Connection } from "../api";

export const MATCH_PATH = "/dashboard/settings/integrations/salescenta/match";

/** Everything SalesCenta, for refreshing after a change. */
export const SALESCENTA_KEY = ["integrations", "salescenta"] as const;
export const STATUS_KEY = SALESCENTA_KEY;
export const MATCHES_KEY = ["integrations", "salescenta", "matches"] as const;
const OPTIONS_KEY = ["integrations", "salescenta", "options"] as const;
const PROMPTS_KEY = ["integrations", "salescenta", "prompts"] as const;
const LEARNED_KEY = ["integrations", "salescenta", "learned"] as const;

export type SalesCentaStatus = {
  connection: Connection | null;
  linkedPeople: number;
  /** Changes still on their way to SalesCenta. */
  pendingChanges: number;
  /** The last few changes SalesCenta refused, from the past 30 days. */
  failedChanges: {
    id: string;
    kind: string;
    employeeId: string | null;
    name: string | null;
    error: string | null;
    at: string;
  }[];
  openPrompts: number;
};

export type SalesCentaStore = { id: string; name: string; isDefault: boolean };
export type SalesCentaRole = {
  name: string;
  displayName: string | null;
  isSystem: boolean;
};

export type Suggestion = {
  employeeId: string;
  /** Ticked to start with: strong evidence, and a store to give. */
  preTick: boolean;
  strength: "strong" | "hint" | "none";
  /** A SalesCenta role name, or null for "doesn't use SalesCenta". */
  roleName: string | null;
  storeIds: string[];
  /** Every store, like most colleagues in their job (storeIds lists them). */
  allStores?: boolean;
  /** Why, in plain words: "Like 4 others in Sales Associate". */
  reason: string | null;
};

export type MatchedPair = {
  employeeId: string;
  userId: string;
  name: string;
  email: string;
  jobRoleTitle: string | null;
  salescentaName: string;
  salescentaRole: string | null;
  salescentaActive: boolean;
};

export type OddReason =
  "name_differs" | "left_in_centahr" | "inactive_in_salescenta";

/** Someone in CentaHR who might be given SalesCenta access. */
export type AccessCandidate = {
  employeeId: string;
  name: string;
  jobRoleTitle: string | null;
  officeName: string | null;
  suggestion: Suggestion | null;
  /** A short tag on the row, e.g. "Has a SalesCenta account". */
  note?: string | null;
  /** Start ticked whatever the suggestion says. */
  preTick?: boolean;
};

export type SalesCentaMatches = {
  alreadyLinked: number;
  /** Same work email and name, current in both. */
  confident: MatchedPair[];
  /** Confirmed one by one. */
  odd: (MatchedPair & { reason: OddReason })[];
  /** Current staff who aren't on SalesCenta yet. */
  whoElse: AccessCandidate[];
  stores: SalesCentaStore[];
  roles: SalesCentaRole[];
};

export type AccessGrant = {
  employeeId: string;
  roleName: string;
  storeIds: string[];
  /** Every store, including ones SalesCenta adds later. */
  allStores?: boolean;
};

export type SalesCentaOptions = {
  /** False when SalesCenta isn't connected: ask nothing. */
  connected: boolean;
  stores: SalesCentaStore[];
  roles: SalesCentaRole[];
};

/** Someone just hired or uploaded: on SalesCenta already, or a suggestion. */
export type SuggestedPerson = AccessCandidate & {
  current: boolean;
  /** linked: already linked; existing: has a SalesCenta account with this email. */
  status: "linked" | "existing" | "new";
  existingUserId: string | null;
};

export type SalesCentaSuggestions = {
  people: SuggestedPerson[];
  stores: SalesCentaStore[];
  roles: SalesCentaRole[];
};

/** A one-tap question: a new job, a new office, or someone who left. */
export type SalesCentaPrompt = {
  id: string;
  employeeId: string;
  kind: "role" | "store" | "leave";
  suggestedRole: string | null;
  suggestedStoreIds: string[];
  /** The question itself, ready to show. */
  reason: string | null;
  createdAt: string;
  firstName: string | null;
  lastName: string | null;
};

export type SalesCentaPerson = {
  connected: boolean;
  link: {
    active: boolean;
    roleName: string | null;
    storeIds: string[];
    allStores?: boolean;
    linkedAt: string;
    endedAt: string | null;
  } | null;
  latestChange: {
    kind: string;
    status: "pending" | "sent" | "failed";
    error: string | null;
  } | null;
  prompts: SalesCentaPrompt[];
};

/** "Showroom Attendant → Sell (5 people)" */
export type LearnedRow = {
  jobRoleId: string;
  jobRoleTitle: string | null;
  /** null: doesn't use SalesCenta. */
  roleName: string | null;
  people: number;
  setByYou: boolean;
};

/**
 * Refreshes what SalesCenta screens show after a change, except lists being
 * worked through (matches, suggestions), which would lose people's ticks.
 */
export function refreshSalesCenta(queryClient: QueryClient) {
  void queryClient.invalidateQueries({
    queryKey: SALESCENTA_KEY,
    predicate: (query) =>
      query.queryKey[2] !== "matches" && query.queryKey[2] !== "suggestions",
  });
}

function useSignedIn() {
  const { data: session } = useSession();
  return Boolean(session?.backendTokens?.accessToken);
}

/** Linked people, changes waiting or refused: for the SalesCenta sheet. */
export function useSalesCentaStatus(enabled: boolean) {
  const axios = useAxiosAuth();
  const signedIn = useSignedIn();
  return useQuery<SalesCentaStatus>({
    queryKey: STATUS_KEY,
    enabled: signedIn && enabled,
    queryFn: async () =>
      (await axios.get("/api/integrations/salescenta")).data.data,
  });
}

/**
 * Who works in both, the odd ones, and who else might use SalesCenta. Read
 * live from SalesCenta, and only refetched on purpose, so ticks and choices
 * on the page aren't reset under the person's hands.
 */
export function useSalesCentaMatches() {
  const axios = useAxiosAuth();
  const signedIn = useSignedIn();
  return useQuery<SalesCentaMatches>({
    queryKey: MATCHES_KEY,
    enabled: signedIn,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    queryFn: async () =>
      (await axios.get("/api/integrations/salescenta/matches")).data.data,
  });
}

export function useConfirmMatches() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      links: { employeeId: string; userId: string }[];
      switchOff: { employeeId: string; userId: string }[];
    }) =>
      (await axios.post("/api/integrations/salescenta/matches", body)).data
        .data as {
        linked: number;
        switchedOff: number;
      },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STATUS_KEY, exact: true });
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  });
}

/** Gives the ticked people access; the unticked are remembered as "doesn't use it". */
export function useGrantAccess() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: { grants: AccessGrant[]; declined: string[] }) =>
      (await axios.post("/api/integrations/salescenta/access", body)).data
        .data as {
        queued: number;
        declined: number;
      },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: STATUS_KEY, exact: true });
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  });
}

export function useDisconnectSalesCenta() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => axios.delete("/api/integrations/salescenta"),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: MATCHES_KEY });
      void queryClient.invalidateQueries({ queryKey: ["integrations"] });
      toast.success("SalesCenta disconnected");
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  });
}

/**
 * Whether to ask about SalesCenta outside Integrations, and its stores and
 * roles to name things by. Anyone who adds staff can read it.
 */
export function useSalesCentaOptions(enabled = true) {
  const axios = useAxiosAuth();
  const signedIn = useSignedIn();
  return useQuery<SalesCentaOptions>({
    queryKey: OPTIONS_KEY,
    enabled: signedIn && enabled,
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async () =>
      (await axios.get("/api/integrations/salescenta/options")).data.data,
  });
}

/** Suggestions for people just hired or uploaded, or one person on their profile. */
export function useSalesCentaSuggestions(
  employeeIds: string[],
  enabled = true,
) {
  const axios = useAxiosAuth();
  const signedIn = useSignedIn();
  return useQuery<SalesCentaSuggestions>({
    queryKey: ["integrations", "salescenta", "suggestions", employeeIds],
    enabled: signedIn && enabled && employeeIds.length > 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    queryFn: async () =>
      (
        await axios.post("/api/integrations/salescenta/suggestions", {
          employeeIds,
        })
      ).data.data,
  });
}

export function useSalesCentaPerson(employeeId: string, enabled = true) {
  const axios = useAxiosAuth();
  const signedIn = useSignedIn();
  return useQuery<SalesCentaPerson>({
    queryKey: ["integrations", "salescenta", "person", employeeId],
    enabled: signedIn && enabled && Boolean(employeeId),
    retry: false,
    queryFn: async () =>
      (await axios.get(`/api/integrations/salescenta/people/${employeeId}`))
        .data.data,
  });
}

export function useSalesCentaPrompts(enabled = true) {
  const axios = useAxiosAuth();
  const signedIn = useSignedIn();
  return useQuery<SalesCentaPrompt[]>({
    queryKey: PROMPTS_KEY,
    enabled: signedIn && enabled,
    queryFn: async () =>
      (await axios.get("/api/integrations/salescenta/prompts")).data.data,
  });
}

/** One tap: yes (change it in SalesCenta) or no. */
export function useAnswerPrompt() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, accept }: { id: string; accept: boolean }) =>
      (
        await axios.post(`/api/integrations/salescenta/prompts/${id}`, {
          accept,
        })
      ).data.data as {
        accepted: boolean;
        queued: number;
      },
    onSuccess: (result) => {
      refreshSalesCenta(queryClient);
      toast.success(result.accepted ? "Sent to SalesCenta" : "Left as it is");
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  });
}

export function useLearned(enabled = true) {
  const axios = useAxiosAuth();
  const signedIn = useSignedIn();
  return useQuery<LearnedRow[]>({
    queryKey: LEARNED_KEY,
    enabled: signedIn && enabled,
    queryFn: async () =>
      (await axios.get("/api/integrations/salescenta/learned")).data.data,
  });
}

/** Corrects one line of "What CentaHR has learned", or lets it learn again. */
export function useSetPattern() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      jobRoleId,
      ...body
    }: {
      jobRoleId: string;
      roleName: string | null;
      clear?: boolean;
    }) =>
      (
        await axios.put(
          `/api/integrations/salescenta/learned/${jobRoleId}`,
          body,
        )
      ).data.data as LearnedRow[],
    onSuccess: (rows) => queryClient.setQueryData(LEARNED_KEY, rows),
    onError: (error) => toast.error(extractErrorMessage(error)),
  });
}
