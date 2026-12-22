"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useCallback, useMemo } from "react";

import { type ChatPerson, chatKeys, useChatAction, useChatClient } from "./api";

export type ChatRules = {
  version: number;
  rules: { title: string; text: string }[];
  /** When you agreed to this version. Null until you do. */
  acceptedAt: string | null;
};

export type BlockedPerson = ChatPerson & { blockedAt: string };

/** Someone you can block or report. */
export type SafetyPerson = Pick<ChatPerson, "userId" | "name" | "firstName">;

/** An account that can't use chat, or an API from before this was added. */
const unavailable = (error: unknown) =>
  isAxiosError(error) && [403, 404].includes(error.response?.status ?? 0);

/** The rules everyone agrees to once before posting. Null if there are none to agree to. */
export function useChatRules() {
  const { axios, enabled } = useChatClient();
  const query = useQuery({
    queryKey: chatKeys.rules,
    enabled,
    staleTime: 10 * 60_000,
    queryFn: () => fetchRules(axios),
  });
  return { ...query, reload: () => fetchRules(axios) };
}

async function fetchRules(axios: ReturnType<typeof useChatClient>["axios"]) {
  try {
    return (await axios.get("/api/chat/rules")).data.data as ChatRules;
  } catch (error) {
    if (unavailable(error)) return null;
    throw error;
  }
}

/** People you've blocked, latest first. */
export function useBlockedPeople() {
  const { axios, enabled } = useChatClient();
  return useQuery({
    queryKey: chatKeys.blocks,
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      try {
        return (await axios.get("/api/chat/blocks")).data.data as BlockedPerson[];
      } catch (error) {
        if (unavailable(error)) return [];
        throw error;
      }
    },
  });
}

/** Their user ids, to hide what they post. */
export function useBlockedIds() {
  const { data } = useBlockedPeople();
  return useMemo(() => new Set(data?.map((person) => person.userId)), [data]);
}

export function useBlocking() {
  const qc = useQueryClient();
  const run = useChatAction();

  // The list, the badge and who you can message all change with a block.
  const refresh = useCallback(() => void qc.invalidateQueries({ queryKey: chatKeys.all }), [qc]);

  const block = useCallback(
    async (userId: string) => {
      const done = await run((api) => api.post("/api/chat/blocks", { userId }), "Not blocked");
      if (done) refresh();
      return Boolean(done);
    },
    [refresh, run],
  );

  const unblock = useCallback(
    async (userId: string) => {
      const done = await run((api) => api.delete(`/api/chat/blocks/${userId}`), "Still blocked");
      if (done) refresh();
      return Boolean(done);
    },
    [refresh, run],
  );

  return { block, unblock };
}
