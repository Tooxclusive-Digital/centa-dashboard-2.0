import { differenceInCalendarDays, format, isToday, isYesterday, parseISO } from "date-fns";

import type { ChatMessage, ChatSummary } from "./api";

/** In the chat list: a time today, a weekday this week, else a date. */
export function listTime(iso: string) {
  const date = parseISO(iso);
  if (isToday(date)) return format(date, "HH:mm");
  if (isYesterday(date)) return "Yesterday";
  if (differenceInCalendarDays(new Date(), date) < 7) return format(date, "EEEE");
  return format(date, "d MMM yyyy");
}

/** Between days in a chat. */
export function dayLabel(iso: string) {
  const date = parseISO(iso);
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, differenceInCalendarDays(new Date(), date) < 7 ? "EEEE" : "EEEE d MMMM yyyy");
}

export const messageTime = (iso: string) => format(parseISO(iso), "HH:mm");

/** The last line in the chat list: "You: …", "Kemi: …" or a system line. */
export function preview(summary: ChatSummary, me: string | null) {
  const last = summary.lastMessage;
  if (!last) return summary.kind === "group" ? "No messages yet" : "Say hello";
  if (last.deletedAt) return "Message deleted";
  if (last.kind === "system") return last.body;
  const body = last.body.replace(/\s+/g, " ");
  if (last.senderId === me) return `You: ${body}`;
  return summary.kind === "group" && last.senderName ? `${last.senderName}: ${body}` : body;
}

/** Same person, within five minutes: one block, one name. */
export function continues(previous: ChatMessage | undefined, message: ChatMessage) {
  return (
    previous !== undefined &&
    previous.kind === "text" &&
    message.kind === "text" &&
    previous.senderId === message.senderId &&
    parseISO(message.createdAt).getTime() - parseISO(previous.createdAt).getTime() < 5 * 60_000 &&
    dayLabel(previous.createdAt) === dayLabel(message.createdAt)
  );
}

/** Splits text into plain runs and web links, to draw links as links. */
export function linkify(text: string): { text: string; href?: string }[] {
  const parts: { text: string; href?: string }[] = [];
  const pattern = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/gi;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > last) parts.push({ text: text.slice(last, start) });
    parts.push({ text: match[0], href: match[0] });
    last = start + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
