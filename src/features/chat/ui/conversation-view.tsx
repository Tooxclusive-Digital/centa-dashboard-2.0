"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { focusRing } from "@/shared/ui/focus-ring";
import { ArrowLeftIcon, MoreHorizontalIcon, MoreVerticalIcon, PaperclipIcon, SendIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { PersonAvatar } from "@/shared/ui/person-avatar";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import {
  ATTACHMENT_ACCEPT,
  type ChatMessage,
  type ChatPerson,
  type ChatSummary,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS,
  MAX_MESSAGE_LENGTH,
  chatKeys,
  putMessage,
  refreshChat,
  useChatAction,
  useChatClient,
  useConversation,
  useMessages,
  useSendMessage,
  useUploadAttachment,
} from "../api";
import { continues, dayLabel, linkify, messageTime } from "../format";
import { type SafetyPerson, useBlockedIds, useBlocking } from "../safety";
import { MessageAttachments, type PendingFile, PendingFiles } from "./attachments";
import { ChatAvatar } from "./chat-avatar";
import { ChatPaneSkeleton } from "./chat-shell";
import { AddPeopleDialog, GroupPeopleDialog, RenameGroupDialog } from "./group-dialogs";
import { BlockDialog, ReportDialog, type ReportTarget } from "./report-dialog";
import { useRulesGate } from "./rules-dialog";

/** Unsent text, per chat, kept while you look at another one. */
const drafts = new Map<string, string>();

export function ConversationView({ id, basePath }: { id: string; basePath: string }) {
  const conversation = useConversation(id);
  const messages = useMessages(id);
  useMarkRead(id, messages.data?.pages[0]?.messages.at(-1));

  if (conversation.isPending) return <ChatPaneSkeleton />;
  if (!conversation.data) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <h2 className="font-display text-lg font-semibold text-ink">This chat isn’t available</h2>
        <p className="max-w-sm text-sm text-ink-2">You may have left it, or been taken out of the group.</p>
        <Button variant="outline" asChild>
          <Link href={basePath}>Back to messages</Link>
        </Button>
      </div>
    );
  }

  const chat = conversation.data;
  return (
    <>
      <ConversationHeader chat={chat} basePath={basePath} />
      {messages.isPending ? (
        <div className="flex-1" />
      ) : !messages.data ? (
        <div className="flex-1 p-5">
          <LoadError message="Messages didn’t load." onRetry={() => messages.refetch()} />
        </div>
      ) : (
        <MessageList chat={chat} query={messages} />
      )}
      <Composer chat={chat} />
    </>
  );
}

/** Reads the chat while it's on screen: when it opens, and as messages arrive. */
function useMarkRead(id: string, newest: ChatMessage | undefined) {
  const qc = useQueryClient();
  const { axios } = useChatClient();
  const marked = useRef<string | null>(null);

  useEffect(() => {
    const read = () => {
      if (!newest || newest.pending || document.visibilityState !== "visible") return;
      if (marked.current === newest.id) return;
      marked.current = newest.id;
      axios
        .post(`/api/chat/conversations/${id}/read`)
        .then(() => refreshChat(qc))
        .catch(() => {
          marked.current = null;
        });
    };
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [axios, id, newest, qc]);
}

function ConversationHeader({ chat, basePath }: { chat: ChatSummary; basePath: string }) {
  const qc = useQueryClient();
  const router = useRouter();
  const { me } = useChatClient();
  const run = useChatAction();
  const [dialog, setDialog] = useState<"rename" | "people" | "add" | "leave" | null>(null);
  const [blocking, setBlocking] = useState<SafetyPerson | null>(null);
  const [reporting, setReporting] = useState<ReportTarget | null>(null);
  const blockedIds = useBlockedIds();
  const { unblock } = useBlocking();
  const isGroup = chat.kind === "group";
  const other = chat.other;

  const report = (person: ChatPerson) => setReporting({ kind: "person", id: person.userId, name: person.name });

  const subtitle = isGroup
    ? `${chat.members.length} ${chat.members.length === 1 ? "person" : "people"}`
    : chat.other && !chat.other.active
      ? "No longer works here"
      : (chat.other?.jobRole ?? "");

  const toggleMute = async () => {
    const done = await run<{ muted: boolean }>(
      (api) => api.patch(`/api/chat/conversations/${chat.id}/mute`, { muted: !chat.muted }),
      "Notifications not changed",
    );
    if (!done) return;
    qc.setQueryData<ChatSummary>(chatKeys.conversation(chat.id), (c) => (c ? { ...c, muted: done.muted } : c));
    refreshChat(qc);
  };

  const leave = async () => {
    const done = await run((api) => api.delete(`/api/chat/conversations/${chat.id}/members/${me}`), "You didn’t leave");
    if (!done) return false;
    qc.removeQueries({ queryKey: chatKeys.conversation(chat.id) });
    qc.removeQueries({ queryKey: chatKeys.messages(chat.id) });
    refreshChat(qc);
    router.push(basePath);
  };

  return (
    <header className="flex items-center gap-3 border-b border-line-soft px-3 py-3 sm:px-5">
      <Button variant="ghost" size="icon" asChild className="md:hidden">
        <Link href={basePath} aria-label="Back to chats">
          <ArrowLeftIcon />
        </Link>
      </Button>
      <ChatAvatar chat={chat} />
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-[15px] font-semibold text-ink">{chat.name}</h2>
        {subtitle ? (
          isGroup ? (
            <button
              type="button"
              onClick={() => setDialog("people")}
              className={cn("cursor-pointer rounded text-[13px] text-ink-3 hover:text-ink hover:underline", focusRing)}
            >
              {subtitle}
            </button>
          ) : (
            <p className="truncate text-[13px] text-ink-3">{subtitle}</p>
          )
        ) : null}
      </div>
      {chat.muted ? <span className="hidden text-[12.5px] text-ink-3 sm:inline">Muted</span> : null}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Chat options">
            <MoreVerticalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={4} className="min-w-[200px]">
          <DropdownMenuItem onSelect={toggleMute}>
            {chat.muted ? "Unmute notifications" : "Mute notifications"}
          </DropdownMenuItem>
          {!isGroup && chat.other?.active ? (
            <DropdownMenuItem onSelect={() => setDialog("add")}>Add people</DropdownMenuItem>
          ) : null}
          {other ? (
            <>
              <DropdownMenuSeparator />
              {blockedIds.has(other.userId) ? (
                <DropdownMenuItem onSelect={() => void unblock(other.userId)}>Unblock {other.firstName}</DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => setBlocking(other)}>Block {other.firstName}</DropdownMenuItem>
              )}
              <DropdownMenuItem className="text-danger-ink" onSelect={() => report(other)}>
                Report {other.firstName} to HR
              </DropdownMenuItem>
            </>
          ) : null}
          {isGroup ? (
            <>
              <DropdownMenuItem onSelect={() => setDialog("people")}>People in this group</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setDialog("add")}>Add people</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setDialog("rename")}>Rename group</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-danger-ink" onSelect={() => setDialog("leave")}>
                Leave group
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      {isGroup ? (
        <>
          <RenameGroupDialog
            key={`rename-${chat.name}`}
            chat={chat}
            open={dialog === "rename"}
            onOpenChange={(open) => setDialog(open ? "rename" : null)}
          />
          <GroupPeopleDialog
            chat={chat}
            open={dialog === "people"}
            onOpenChange={(open) => setDialog(open ? "people" : null)}
            onAdd={() => setDialog("add")}
            onBlock={(person) => {
              setDialog(null);
              setBlocking(person);
            }}
            onReport={(person) => {
              setDialog(null);
              report(person);
            }}
          />
          <ConfirmDialog
            open={dialog === "leave"}
            onOpenChange={(open) => setDialog(open ? "leave" : null)}
            title={`Leave ${chat.name}?`}
            description="You won’t get its messages, and you’ll lose what was said. Someone in the group can add you back."
            confirmLabel="Leave group"
            onConfirm={leave}
          />
        </>
      ) : null}
      <AddPeopleDialog
        chat={chat}
        basePath={basePath}
        open={dialog === "add"}
        onOpenChange={(open) => setDialog(open ? "add" : null)}
      />
      <BlockDialog person={blocking} onClose={() => setBlocking(null)} />
      <ReportDialog target={reporting} onClose={() => setReporting(null)} />
    </header>
  );
}

type MessagesQuery = ReturnType<typeof useMessages>;

function MessageList({ chat, query }: { chat: ChatSummary; query: MessagesQuery }) {
  const qc = useQueryClient();
  const { me } = useChatClient();
  const run = useChatAction();
  const send = useSendMessage(chat.id);
  const scroller = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const keepFromBottom = useRef<number | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ChatMessage | null>(null);
  const [reporting, setReporting] = useState<ReportTarget | null>(null);
  const [blocking, setBlocking] = useState<SafetyPerson | null>(null);
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set());
  const blockedIds = useBlockedIds();
  const isHidden = (message: ChatMessage | undefined) =>
    chat.kind === "group" &&
    message?.kind !== "system" &&
    Boolean(message?.senderId && blockedIds.has(message.senderId) && !revealed.has(message.id));

  const pages = useMemo(() => query.data?.pages ?? [], [query.data]);
  const list = useMemo(() => [...pages].reverse().flatMap((p) => p.messages), [pages]);
  const people = useMemo(() => {
    const out: Record<string, ChatPerson> = {};
    for (const member of chat.members) out[member.userId] = member;
    for (const page of pages) Object.assign(out, page.people);
    return out;
  }, [chat.members, pages]);
  const nameOf = (id: string | null) => (id ? (people[id]?.name ?? "Former colleague") : "Centa");
  const last = list.at(-1);
  const seen = seenFor(chat, list, me);

  // Stay at the bottom as messages arrive, unless you've scrolled up to read.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (keepFromBottom.current !== null) {
      el.scrollTop = el.scrollHeight - keepFromBottom.current;
      keepFromBottom.current = null;
      return;
    }
    if (atBottom.current || last?.senderId === me) el.scrollTop = el.scrollHeight;
  }, [list.length, last?.id, last?.senderId, me]);

  const loadOlder = () => {
    const el = scroller.current;
    if (el) keepFromBottom.current = el.scrollHeight - el.scrollTop;
    void query.fetchNextPage();
  };

  const saveEdit = async (message: ChatMessage, body: string) => {
    const updated = await run<ChatMessage>((api) => api.patch(`/api/chat/messages/${message.id}`, { body }), "Message not changed");
    if (!updated) return;
    putMessage(qc, updated);
    setEditing(null);
    refreshChat(qc);
  };

  const remove = async () => {
    if (!deleting) return;
    const updated = await run<ChatMessage>((api) => api.delete(`/api/chat/messages/${deleting.id}`), "Message not deleted");
    if (!updated) return false;
    putMessage(qc, updated);
    refreshChat(qc);
  };

  return (
    <div
      ref={scroller}
      onScroll={() => {
        const el = scroller.current;
        if (el) atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}
      className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5"
    >
      {query.hasNextPage ? (
        <div className="mb-3 flex justify-center">
          <Button variant="outline" size="sm" onClick={loadOlder} isLoading={query.isFetchingNextPage}>
            Show earlier messages
          </Button>
        </div>
      ) : list.length ? (
        <p className="mb-4 text-center text-[12.5px] text-ink-3">
          {chat.kind === "group" ? "The start of the group" : `The start of your chat with ${chat.name}`}
        </p>
      ) : null}

      {list.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
          <ChatAvatar chat={chat} size="lg" />
          <p className="text-sm font-semibold text-ink">{chat.name}</p>
          <p className="max-w-xs text-[13px] text-ink-3">Say hello. Only the people in this chat can read it.</p>
        </div>
      ) : (
        <ol className="flex flex-col">
          {list.map((message, index) => {
            const previous = list[index - 1];
            const next = list[index + 1];
            const newDay = !previous || dayLabel(previous.createdAt) !== dayLabel(message.createdAt);
            const sender = message.senderId ? people[message.senderId] : undefined;
            const hidden = isHidden(message);
            // A run from someone you've blocked is one line, under its first message.
            const inRun = hidden && !newDay && isHidden(previous) && previous.senderId === message.senderId;
            if (inRun) return null;
            return (
              <li key={message.clientId ?? message.id}>
                {newDay ? (
                  <div className="my-3 flex items-center gap-3" role="separator">
                    <span className="h-px flex-1 bg-line-soft" />
                    <span className="text-[12px] font-medium text-ink-3">{dayLabel(message.createdAt)}</span>
                    <span className="h-px flex-1 bg-line-soft" />
                  </div>
                ) : null}
                {message.kind === "system" ? (
                  <p className="my-2 text-center text-[12.5px] text-ink-3">
                    {message.body} · {messageTime(message.createdAt)}
                  </p>
                ) : hidden ? (
                  <HiddenMessages
                    name={nameOf(message.senderId)}
                    ids={runFrom(list, index, isHidden)}
                    onShow={(ids) => setRevealed((now) => new Set([...now, ...ids]))}
                  />
                ) : (
                  <MessageBubble
                    conversationId={chat.id}
                    message={message}
                    mine={message.senderId === me}
                    group={chat.kind === "group"}
                    first={!continues(previous, message)}
                    lastOfBlock={!next || !continues(message, next)}
                    sender={sender}
                    senderName={nameOf(message.senderId)}
                    seen={seen?.id === message.id ? seen.label : null}
                    editing={editing === message.id}
                    onEdit={() => setEditing(message.id)}
                    onCancelEdit={() => setEditing(null)}
                    onSaveEdit={(body) => saveEdit(message, body)}
                    onDelete={() => setDeleting(message)}
                    onReport={() =>
                      setReporting({
                        kind: "message",
                        id: message.id,
                        name: nameOf(message.senderId),
                        quote: message.body || undefined,
                      })
                    }
                    onBlock={
                      sender?.active && !blockedIds.has(sender.userId) ? () => setBlocking(sender) : undefined
                    }
                    onRetry={() =>
                      message.clientId && void send(message.body, message.attachments ?? [], message.clientId)
                    }
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => (open ? null : setDeleting(null))}
        title="Delete this message?"
        description="It’s removed for everyone in the chat."
        confirmLabel="Delete"
        onConfirm={remove}
      />
      <ReportDialog target={reporting} onClose={() => setReporting(null)} />
      <BlockDialog person={blocking} onClose={() => setBlocking(null)} />
    </div>
  );
}

/** The ids of a run of hidden messages from one person, on one day. */
function runFrom(list: ChatMessage[], start: number, isHidden: (message: ChatMessage) => boolean) {
  const first = list[start];
  const ids: string[] = [];
  for (const message of list.slice(start)) {
    if (!isHidden(message) || message.senderId !== first.senderId) break;
    if (dayLabel(message.createdAt) !== dayLabel(first.createdAt)) break;
    ids.push(message.id);
  }
  return ids;
}

function HiddenMessages({
  name,
  ids,
  onShow,
}: {
  name: string;
  ids: string[];
  onShow: (ids: string[]) => void;
}) {
  return (
    <p className="my-2 px-1 text-[13px] text-ink-3">
      {ids.length === 1 ? "A message" : `${ids.length} messages`} from {name}, who you blocked.{" "}
      <button
        type="button"
        onClick={() => onShow(ids)}
        className={cn("cursor-pointer rounded font-semibold text-primary hover:underline", focusRing)}
      >
        Show
      </button>
    </p>
  );
}

/** Under your latest message: "Seen", or "Seen by 3" in a group. */
function seenFor(chat: ChatSummary, list: ChatMessage[], me: string | null) {
  const mine = [...list].reverse().find((m) => m.senderId === me && m.kind === "text" && !m.pending && !m.failed);
  if (!mine) return null;
  const others = chat.members.filter((m) => m.userId !== me);
  const readers = others.filter((m) => m.lastReadAt && m.lastReadAt >= mine.createdAt);
  if (!readers.length) return null;
  if (chat.kind === "direct") return { id: mine.id, label: "Seen" };
  return { id: mine.id, label: readers.length === others.length ? "Seen by everyone" : `Seen by ${readers.length}` };
}

function MessageBubble({
  conversationId,
  message,
  mine,
  group,
  first,
  lastOfBlock,
  sender,
  senderName,
  seen,
  editing,
  onEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete,
  onReport,
  onBlock,
  onRetry,
}: {
  conversationId: string;
  message: ChatMessage;
  mine: boolean;
  group: boolean;
  first: boolean;
  lastOfBlock: boolean;
  sender?: ChatPerson;
  senderName: string;
  seen: string | null;
  editing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSaveEdit: (body: string) => void;
  onDelete: () => void;
  onReport: () => void;
  /** Left out for someone who has left, or is blocked already. */
  onBlock?: () => void;
  onRetry: () => void;
}) {
  const qc = useQueryClient();
  const deleted = Boolean(message.deletedAt);
  const files = deleted ? [] : (message.attachments ?? []);
  const hasText = deleted || message.body.trim() !== "";
  const showAvatar = group && !mine;
  const canAct = !deleted && !message.pending && !message.failed;

  return (
    <div className={cn("group flex items-end gap-2", mine ? "justify-end" : "justify-start", first ? "mt-3" : "mt-0.5")}>
      {showAvatar ? (
        lastOfBlock ? (
          <PersonAvatar name={senderName} src={sender?.avatarUrl} size="sm" className="mb-5" />
        ) : (
          <span className="w-8 shrink-0" />
        )
      ) : null}

      <div className={cn("flex max-w-[78%] flex-col sm:max-w-[68%]", mine ? "items-end" : "items-start")}>
        {group && !mine && first ? (
          <span className="mb-1 px-1 text-[12.5px] font-semibold text-ink-2">{senderName}</span>
        ) : null}

        <div className={cn("flex items-center gap-1", mine ? "flex-row-reverse" : "flex-row")}>
          {editing ? (
            <EditBox
              initial={message.body}
              allowEmpty={files.length > 0}
              onCancel={onCancelEdit}
              onSave={onSaveEdit}
            />
          ) : (
            <div className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start", message.pending && "opacity-70")}>
              {files.length ? (
                <MessageAttachments
                  files={files}
                  mine={mine}
                  onExpired={() => void qc.invalidateQueries({ queryKey: chatKeys.messages(conversationId) })}
                />
              ) : null}
              {hasText ? (
            <div
              className={cn(
                "whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[14.5px] leading-relaxed",
                deleted
                  ? "border border-line-soft bg-white italic text-ink-3"
                  : mine
                    ? "bg-primary text-white"
                    : "bg-fill text-ink",
                message.failed && "ring-2 ring-danger/50",
              )}
              title={messageTime(message.createdAt)}
            >
              {deleted ? "Message deleted" : <MessageText body={message.body} mine={mine} />}
            </div>
              ) : null}
            </div>
          )}

          {canAct && !editing ? (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Message options"
                  className={cn(
                    "flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-3 opacity-0 transition-opacity hover:bg-fill hover:text-ink group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100",
                    focusRing,
                  )}
                >
                  <MoreHorizontalIcon className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align={mine ? "end" : "start"} sideOffset={4} className="min-w-[160px]">
                {mine ? (
                  <>
                    <DropdownMenuItem onSelect={onEdit}>Edit</DropdownMenuItem>
                    <DropdownMenuItem className="text-danger-ink" onSelect={onDelete}>
                      Delete
                    </DropdownMenuItem>
                  </>
                ) : (
                  <>
                    <DropdownMenuItem className="text-danger-ink" onSelect={onReport}>
                      Report to HR
                    </DropdownMenuItem>
                    {onBlock ? (
                      <DropdownMenuItem className="text-danger-ink" onSelect={onBlock}>
                        Block {sender?.firstName ?? senderName}
                      </DropdownMenuItem>
                    ) : null}
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>

        {message.failed ? (
          <span className="mt-1 px-1 text-[12px] text-danger-ink">
            Not sent ·{" "}
            <button type="button" onClick={onRetry} className={cn("cursor-pointer font-semibold underline", focusRing)}>
              Try again
            </button>
          </span>
        ) : message.pending ? (
          <span className="mt-1 px-1 text-[12px] text-ink-3">Sending…</span>
        ) : lastOfBlock || seen ? (
          <span className="mt-1 px-1 text-[12px] text-ink-3">
            {messageTime(message.createdAt)}
            {message.editedAt && !deleted ? " · Edited" : ""}
            {seen ? ` · ${seen}` : ""}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function MessageText({ body, mine }: { body: string; mine: boolean }) {
  return (
    <>
      {linkify(body).map((part, i) =>
        part.href ? (
          <a
            key={i}
            href={part.href}
            target="_blank"
            rel="noopener noreferrer"
            className={cn("underline underline-offset-2", mine ? "text-white" : "text-primary")}
          >
            {part.text}
          </a>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}

function EditBox({
  initial,
  allowEmpty,
  onCancel,
  onSave,
}: {
  initial: string;
  /** A message with files can lose its text. */
  allowEmpty: boolean;
  onCancel: () => void;
  onSave: (body: string) => void;
}) {
  const [value, setValue] = useState(initial);
  const save = () => {
    const body = value.trim();
    if (body === initial.trim() || (!body && !allowEmpty)) return onCancel();
    onSave(body);
  };
  return (
    <div className="flex w-[min(520px,70vw)] flex-col gap-2 rounded-2xl border border-line bg-white p-2">
      <textarea
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onCancel();
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            save();
          }
        }}
        maxLength={MAX_MESSAGE_LENGTH}
        rows={3}
        autoFocus
        aria-label="Edit message"
        className="w-full resize-none rounded-lg px-2 py-1 text-[14.5px] text-ink outline-none"
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" onClick={save}>
          Save
        </Button>
      </div>
    </div>
  );
}

function Composer({ chat }: { chat: ChatSummary }) {
  const send = useSendMessage(chat.id);
  const upload = useUploadAttachment(chat.id);
  const [text, setText] = useState(() => drafts.get(chat.id) ?? "");
  const [files, setFiles] = useState<PendingFile[]>([]);
  const box = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const left = chat.kind === "direct" && chat.other && !chat.other.active;
  const rules = useRulesGate();
  const { unblock } = useBlocking();
  const blockedIds = useBlockedIds();
  const [unblocking, setUnblocking] = useState(false);
  const blockedOther =
    chat.kind === "direct" && chat.other && blockedIds.has(chat.other.userId) ? chat.other : null;

  // Grows with what you type, up to about six lines.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  // Photo previews are local copies: let them go when the chat closes.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const update = (value: string) => {
    setText(value);
    if (value) drafts.set(chat.id, value);
    else drafts.delete(chat.id);
  };

  const patchFile = (key: string, change: Partial<PendingFile>) =>
    setFiles((list) => list.map((f) => (f.key === key ? { ...f, ...change } : f)));

  const addFiles = (picked: File[]) => {
    const room = MAX_ATTACHMENTS - files.length;
    if (picked.length > room) toast.error(`You can send up to ${MAX_ATTACHMENTS} files at a time`);
    for (const file of picked.slice(0, Math.max(room, 0))) {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        toast.error(`${file.name} is too big`, { description: "Files can be up to 7 MB." });
        continue;
      }
      const key = crypto.randomUUID();
      const image = file.type.startsWith("image/");
      const previewUrl = image ? URL.createObjectURL(file) : null;
      if (previewUrl) previews.current.add(previewUrl);
      setFiles((list) => [...list, { key, name: file.name, size: file.size, image, previewUrl, status: "uploading" }]);
      upload(file)
        .then((attachment) => patchFile(key, { status: "ready", attachment }))
        .catch((error) => patchFile(key, { status: "failed", error: extractErrorMessage(error) }));
    }
  };

  const removeFile = (key: string) => setFiles((list) => list.filter((f) => f.key !== key));

  const uploading = files.some((f) => f.status === "uploading");
  const ready = files.flatMap((f) => (f.status === "ready" && f.attachment ? [f.attachment] : []));
  const canSend = !uploading && (text.trim() !== "" || ready.length > 0);

  const submit = () => {
    const body = text.trim();
    if (!canSend) return;
    void rules.ask(async () => {
      update("");
      setFiles([]);
      box.current?.focus();
      if (await send(body, ready)) return;
      // Refused as it stands: hand it back to change, unless they've moved on.
      setText((now) => {
        if (now) return now;
        drafts.set(chat.id, body);
        return body;
      });
      setFiles((now) => (now.length ? now : files));
    });
  };

  if (left) {
    return (
      <p className="border-t border-line-soft px-5 py-4 text-center text-[13px] text-ink-3">
        {chat.name} no longer works here, so you can’t send them messages.
      </p>
    );
  }

  if (blockedOther) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-3 border-t border-line-soft px-5 py-3.5">
        <p className="text-[13px] text-ink-3">
          You blocked {blockedOther.firstName}, so you can’t message each other here.
        </p>
        <Button
          variant="outline"
          size="sm"
          isLoading={unblocking}
          onClick={async () => {
            setUnblocking(true);
            await unblock(blockedOther.userId);
            setUnblocking(false);
          }}
        >
          Unblock {blockedOther.firstName}
        </Button>
      </div>
    );
  }

  return (
    <form
      className="border-t border-line-soft px-3 py-3 sm:px-5"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <PendingFiles files={files} onRemove={removeFile} />
      <div className="flex items-end gap-2">
        <input
          ref={picker}
          type="file"
          multiple
          accept={ATTACHMENT_ACCEPT}
          className="hidden"
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 shrink-0 rounded-xl"
          onClick={() => void rules.ask(() => picker.current?.click())}
          disabled={files.length >= MAX_ATTACHMENTS}
          aria-label="Attach photos or documents"
        >
          <PaperclipIcon />
        </Button>
        <div className="flex min-w-0 flex-1 flex-col">
          <textarea
            ref={box}
            value={text}
            onChange={(event) => update(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                submit();
              }
            }}
            onPaste={(event) => {
              const pasted = Array.from(event.clipboardData.files);
              if (!pasted.length) return;
              event.preventDefault();
              void rules.ask(() => addFiles(pasted));
            }}
            rows={1}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder={chat.kind === "group" ? `Message ${chat.name}` : `Message ${chat.other?.firstName ?? chat.name}`}
            aria-label="Message"
            className="max-h-40 min-h-11 w-full resize-none rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 text-[14.5px] text-ink outline-none placeholder:text-ink-3 focus:border-primary"
          />
          {text.length > MAX_MESSAGE_LENGTH - 500 ? (
            <span className="mt-1 text-right text-[12px] tabular-nums text-ink-3">
              {text.length}/{MAX_MESSAGE_LENGTH}
            </span>
          ) : null}
        </div>
        <Button
          type="submit"
          size="icon"
          className="size-11 rounded-xl"
          disabled={!canSend}
          aria-label={uploading ? "Send, once files finish uploading" : "Send"}
        >
          <SendIcon />
        </Button>
      </div>
      {rules.dialog}
    </form>
  );
}
