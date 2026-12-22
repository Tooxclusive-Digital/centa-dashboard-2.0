import { differenceInCalendarDays, format, isToday, isYesterday, parseISO } from "date-fns";

import type { ChatAttachment, ChatMessage, ChatSummary } from "./api";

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

/** "a photo", "3 photos", "Rota.pdf", "2 files". */
export function filesLabel(files: ChatAttachment[]) {
  const photos = files.filter((f) => f.kind === "image").length;
  if (photos === files.length) return photos === 1 ? "a photo" : `${photos} photos`;
  return files.length === 1 ? files[0].fileName : `${files.length} files`;
}

/** 1.2 MB, 340 KB. */
export function fileSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** The last line in the chat list: "You: …", "Kemi: …" or a system line. */
export function preview(summary: ChatSummary, me: string | null, blocked: Set<string>) {
  const last = summary.lastMessage;
  if (summary.other && blocked.has(summary.other.userId)) return "You blocked them";
  if (!last) return summary.kind === "group" ? "No messages yet" : "Say hello";
  if (last.senderId && blocked.has(last.senderId)) return "Hidden message";
  if (last.deletedAt) return "Message deleted";
  if (last.kind === "system") return last.body;
  if (!last.body.trim() && last.attachments?.length) {
    const sent = `sent ${filesLabel(last.attachments)}`;
    if (last.senderId === me) return `You ${sent}`;
    return summary.kind === "group" && last.senderName ? `${last.senderName} ${sent}` : `Sent ${filesLabel(last.attachments)}`;
  }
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
