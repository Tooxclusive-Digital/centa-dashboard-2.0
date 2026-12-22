"use client";

import {
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useSession } from "next-auth/react";
import { useCallback } from "react";
import { toast } from "sonner";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

export const MAX_MESSAGE_LENGTH = 4000;
export const MAX_ATTACHMENTS = 10;
export const MAX_ATTACHMENT_BYTES = 7 * 1024 * 1024;

/** What the file picker offers; the server checks again. */
export const ATTACHMENT_ACCEPT =
  "image/jpeg,image/png,image/gif,image/webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt";

/** Types by extension: browsers often say nothing, or the wrong thing, for documents. */
const DOCUMENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  csv: "text/csv",
  txt: "text/plain",
};

export type ChatAttachment = {
  id: string;
  fileName: string;
  contentType: string;
  size: number;
  kind: "image" | "file";
  /** Signed, good for about an hour; a refetch brings a new one. */
  url: string;
};

export type ChatPerson = {
  userId: string;
  name: string;
  firstName: string;
  avatarUrl: string | null;
  jobRole: string | null;
  /** Still works here. */
  active: boolean;
};

export type ChatMember = ChatPerson & { role: string; lastReadAt: string | null };

export type ChatMessage = {
  id: string;
  conversationId: string;
  senderId: string | null;
  /** "text", or "system" for "Ada added Bola" lines. */
  kind: string;
  /** Empty once deleted. */
  body: string;
  clientId: string | null;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  attachments: ChatAttachment[];
  /** Only here, while sending. */
  pending?: boolean;
  failed?: boolean;
};

export type ChatSummary = {
  id: string;
  kind: "direct" | "group";
  name: string;
  avatarUrl: string | null;
  other: ChatPerson | null;
  createdBy: string | null;
  members: ChatMember[];
  lastMessage: (ChatMessage & { senderName: string | null }) | null;
  unread: number;
  muted: boolean;
  lastReadAt: string | null;
  updatedAt: string;
};

export type MessagesPage = {
  messages: ChatMessage[];
  hasMore: boolean;
  people: Record<string, ChatPerson>;
};

export type ChatReport = {
  id: string;
  /** Older APIs only had messages, and don't say. */
  kind?: "message" | "person" | "comment" | "post";
  body: string;
  attachments: ChatAttachment[];
  reason: string | null;
  status: "open" | "resolved";
  /** Null for a person. */
  messageSentAt: string | null;
  reportedAt: string;
  /** The post it's on, or the post itself, while it's still there. */
  announcementId?: string | null;
  /** It has already been taken down. */
  removed?: boolean;
  sender: ChatPerson & { employeeId: string | null };
  reportedBy: ChatPerson & { employeeId: string | null };
  resolvedBy: (ChatPerson & { employeeId: string | null }) | null;
  resolvedAt: string | null;
};

export const chatKeys = {
  all: ["chat"] as const,
  list: ["chat", "conversations"] as const,
  conversation: (id: string) => ["chat", "conversation", id] as const,
  messages: (id: string) => ["chat", "messages", id] as const,
  unread: ["chat", "unread"] as const,
  people: (search: string) => ["chat", "people", search] as const,
  reports: (status: string) => ["chat", "reports", status] as const,
  rules: ["chat", "rules"] as const,
  blocks: ["chat", "blocks"] as const,
};

/** The signed-in person and an API client, once there's a session. */
export function useChatClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return {
    axios,
    me: session?.user?.id ?? null,
    enabled: Boolean(session?.backendTokens?.accessToken),
  };
}

export function useConversations() {
  const { axios, enabled } = useChatClient();
  return useQuery({
    queryKey: chatKeys.list,
    enabled,
    queryFn: async () => (await axios.get("/api/chat/conversations")).data.data as ChatSummary[],
  });
}

export function useConversation(id: string) {
  const { axios, enabled } = useChatClient();
  return useQuery({
    queryKey: chatKeys.conversation(id),
    enabled: enabled && Boolean(id),
    retry: false,
    queryFn: async () => (await axios.get(`/api/chat/conversations/${id}`)).data.data as ChatSummary,
  });
}

/** Newest page first; `before` pages back from the oldest message shown. */
export function useMessages(id: string) {
  const { axios, enabled } = useChatClient();
  return useInfiniteQuery({
    queryKey: chatKeys.messages(id),
    enabled: enabled && Boolean(id),
    retry: false,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) =>
      (
        await axios.get(`/api/chat/conversations/${id}/messages`, {
          params: { limit: 50, ...(pageParam ? { before: pageParam } : {}) },
        })
      ).data.data as MessagesPage,
    getNextPageParam: (last) => (last.hasMore ? last.messages[0]?.id : undefined),
  });
}

/** Unread messages across chats you haven't muted. */
export function useChatUnread() {
  const { axios, enabled } = useChatClient();
  return useQuery({
    queryKey: chatKeys.unread,
    enabled,
    // Live events keep it current; this catches anything they missed.
    refetchInterval: 120_000,
    queryFn: async () => ((await axios.get("/api/chat/unread")).data.data as { total: number }).total,
  });
}

export function useChatPeople(search: string, enabled = true) {
  const { axios, enabled: signedIn } = useChatClient();
  return useQuery({
    queryKey: chatKeys.people(search),
    enabled: signedIn && enabled,
    staleTime: 60_000,
    placeholderData: (previous) => previous,
    queryFn: async () =>
      (await axios.get("/api/chat/people", { params: search ? { search } : {} })).data.data as ChatPerson[],
  });
}

export function useChatReports(status: "open" | "resolved" | "all") {
  const { axios, enabled } = useChatClient();
  return useQuery({
    queryKey: chatKeys.reports(status),
    enabled,
    queryFn: async () => (await axios.get("/api/chat/reports", { params: { status } })).data.data as ChatReport[],
  });
}

// -----------------------------------------------------------------------------
// The message cache: new, sent, edited and failed messages land here, from
// this tab or a live event, so every view shows the same thing.
// -----------------------------------------------------------------------------

type MessagesCache = InfiniteData<MessagesPage, string | undefined>;

function updateMessages(
  qc: QueryClient,
  conversationId: string,
  update: (pages: MessagesPage[]) => MessagesPage[],
) {
  qc.setQueryData<MessagesCache>(chatKeys.messages(conversationId), (data) =>
    data ? { ...data, pages: update(data.pages) } : data,
  );
}

/** Adds a message to the newest page, replacing its sending copy if there is one. */
export function putMessage(qc: QueryClient, message: ChatMessage, sender?: ChatPerson) {
  updateMessages(qc, message.conversationId, (pages) => {
    const exists = pages.some((page) =>
      page.messages.some(
        (m) => m.id === message.id || (message.clientId && m.clientId === message.clientId),
      ),
    );
    if (exists) {
      return pages.map((page) => ({
        ...page,
        messages: page.messages.map((m) =>
          m.id === message.id || (message.clientId && m.clientId === message.clientId) ? message : m,
        ),
      }));
    }
    const [newest, ...older] = pages;
    if (!newest) return pages;
    return [
      {
        ...newest,
        messages: [...newest.messages, message],
        people: sender ? { ...newest.people, [sender.userId]: sender } : newest.people,
      },
      ...older,
    ];
  });
}

export function markFailed(qc: QueryClient, conversationId: string, clientId: string) {
  updateMessages(qc, conversationId, (pages) =>
    pages.map((page) => ({
      ...page,
      messages: page.messages.map((m) =>
        m.clientId === clientId ? { ...m, pending: false, failed: true } : m,
      ),
    })),
  );
}

/** Takes out a message the server refused, so it can be changed and sent again. */
export function dropMessage(qc: QueryClient, conversationId: string, clientId: string) {
  updateMessages(qc, conversationId, (pages) =>
    pages.map((page) => ({
      ...page,
      messages: page.messages.filter((m) => m.clientId !== clientId),
    })),
  );
}

/** Someone read up to a time: their "Seen" moves on. */
export function putRead(qc: QueryClient, conversationId: string, userId: string, lastReadAt: string) {
  const update = (summary: ChatSummary | undefined) =>
    summary
      ? {
          ...summary,
          members: summary.members.map((m) => (m.userId === userId ? { ...m, lastReadAt } : m)),
        }
      : summary;
  qc.setQueryData<ChatSummary>(chatKeys.conversation(conversationId), update);
  qc.setQueryData<ChatSummary[]>(chatKeys.list, (list) =>
    list?.map((c) => (c.id === conversationId ? (update(c) as ChatSummary) : c)),
  );
}

/** The list, the badge, and this chat's header. */
export function refreshChat(qc: QueryClient, conversationId?: string) {
  void qc.invalidateQueries({ queryKey: chatKeys.list });
  void qc.invalidateQueries({ queryKey: chatKeys.unread });
  if (conversationId) void qc.invalidateQueries({ queryKey: chatKeys.conversation(conversationId) });
}

// -----------------------------------------------------------------------------
// Actions
// -----------------------------------------------------------------------------

/** Runs an API call; on failure says why in a toast and returns undefined. */
export function useChatAction() {
  const { axios } = useChatClient();
  return useCallback(
    async <T,>(call: (api: typeof axios) => Promise<{ data: { data: T } }>, failure?: string) => {
      try {
        return (await call(axios)).data.data;
      } catch (error) {
        toast.error(failure ?? "That didn’t work", { description: extractErrorMessage(error) });
        return undefined;
      }
    },
    [axios],
  );
}

/** Reads a picked file and uploads it to the chat, ready to send. */
export function useUploadAttachment(conversationId: string) {
  const { axios } = useChatClient();
  return useCallback(
    async (file: File) => {
      const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
      const type = file.type.startsWith("image/") ? file.type : (DOCUMENT_TYPES[extension] ?? file.type);
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("The file couldn’t be read."));
        reader.readAsDataURL(file);
      });
      const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
      const res = await axios.post(`/api/chat/conversations/${conversationId}/attachments`, {
        file: `data:${type || "application/octet-stream"};base64,${base64}`,
        fileName: file.name,
      });
      return res.data.data as ChatAttachment;
    },
    [axios, conversationId],
  );
}

/**
 * Sends a message: shown at once, confirmed or marked failed when the API
 * answers. False when the server refused what it says or who it's for, so
 * sending it again unchanged is no use.
 */
export function useSendMessage(conversationId: string) {
  const qc = useQueryClient();
  const { axios, me } = useChatClient();
  return useCallback(
    async (body: string, attachments: ChatAttachment[] = [], clientId: string = crypto.randomUUID()) => {
      putMessage(qc, {
        id: `pending-${clientId}`,
        conversationId,
        senderId: me,
        kind: "text",
        body,
        clientId,
        createdAt: new Date().toISOString(),
        editedAt: null,
        deletedAt: null,
        attachments,
        pending: true,
      });
      try {
        const res = await axios.post(`/api/chat/conversations/${conversationId}/messages`, {
          body,
          clientId,
          attachmentIds: attachments.map((a) => a.id),
        });
        putMessage(qc, res.data.data as ChatMessage);
        refreshChat(qc);
        return true;
      } catch (error) {
        toast.error("Message not sent", { description: extractErrorMessage(error) });
        const status = isAxiosError(error) ? error.response?.status : undefined;
        if (status !== 400 && status !== 403) {
          markFailed(qc, conversationId, clientId);
          return true;
        }
        dropMessage(qc, conversationId, clientId);
        // A block, or new rules to agree to, may be why.
        if (status === 403) {
          void qc.invalidateQueries({ queryKey: chatKeys.rules });
          void qc.invalidateQueries({ queryKey: chatKeys.blocks });
          refreshChat(qc, conversationId);
        }
        return false;
      }
    },
    [axios, conversationId, me, qc],
  );
}
