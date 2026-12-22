"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import pusherClient, { setChannelAuthorizer } from "@/lib/pusher";

import {
  type ChatMessage,
  type ChatPerson,
  chatKeys,
  putMessage,
  putRead,
  refreshChat,
  useChatClient,
} from "./api";

/**
 * Keeps chat live: joins your own private channel and folds each event into
 * the cache, so the list, the open chat and the badge update anywhere in
 * the app. Renders nothing.
 */
export function ChatRealtime() {
  const qc = useQueryClient();
  const { axios, me, enabled } = useChatClient();

  useEffect(() => {
    if (!enabled || !me) return;
    setChannelAuthorizer(({ socketId, channelName }, callback) => {
      axios
        .post("/api/chat/realtime/auth", { socketId, channelName })
        .then((res) => callback(null, res.data.data))
        .catch((error: Error) => callback(error, null));
    });

    const name = `private-chat-${me}`;
    const channel = pusherClient.subscribe(name);

    channel.bind(
      "message",
      (data: { conversationId: string; message?: ChatMessage; sender?: ChatPerson; refetch?: boolean }) => {
        if (data.message) putMessage(qc, data.message, data.sender);
        else void qc.invalidateQueries({ queryKey: chatKeys.messages(data.conversationId) });
        refreshChat(qc);
      },
    );
    channel.bind("message-updated", (data: { conversationId: string; message?: ChatMessage }) => {
      if (data.message) putMessage(qc, data.message);
      else void qc.invalidateQueries({ queryKey: chatKeys.messages(data.conversationId) });
      void qc.invalidateQueries({ queryKey: chatKeys.list });
    });
    channel.bind("read", (data: { conversationId: string; userId: string; lastReadAt: string }) => {
      putRead(qc, data.conversationId, data.userId, data.lastReadAt);
      // You, reading in another tab: your badge goes down here too.
      if (data.userId === me) refreshChat(qc);
    });
    channel.bind("conversation", (data: { conversationId: string }) => {
      refreshChat(qc, data.conversationId);
      void qc.invalidateQueries({ queryKey: chatKeys.messages(data.conversationId) });
    });

    // You blocked or unblocked someone on another device.
    channel.bind("blocks", () => void qc.invalidateQueries({ queryKey: chatKeys.all }));

    return () => {
      channel.unbind_all();
      pusherClient.unsubscribe(name);
      setChannelAuthorizer(null);
    };
  }, [axios, enabled, me, qc]);

  return null;
}
