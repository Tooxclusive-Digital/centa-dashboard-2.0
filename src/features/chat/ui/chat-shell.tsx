"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { focusRing } from "@/shared/ui/focus-ring";
import { BellIcon, MessageIcon, MoreVerticalIcon, PencilIcon, SearchIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";
import { LoadError } from "@/shared/ui/load-error";

import { type ChatSummary, useChatClient, useConversations } from "../api";
import { listTime, preview } from "../format";
import { useBlockedIds } from "../safety";
import { BlockedPeopleDialog } from "./blocked-dialog";
import { ChatAvatar } from "./chat-avatar";
import { NewChatDialog } from "./new-chat-dialog";
import { ChatRulesDialog } from "./rules-dialog";

/**
 * Messages: your chats on the left, the open one on the right. On a phone
 * one shows at a time: the list, or the chat you opened.
 */
export function ChatShell({
  basePath,
  className,
  children,
}: {
  basePath: string;
  /** Its height, which depends on the frame around it. */
  className?: string;
  children: React.ReactNode;
}) {
  const params = useParams<{ id?: string }>();
  const selected = params?.id ?? null;

  return (
    <div
      className={cn(
        "flex min-h-[440px] overflow-hidden rounded-[20px] border border-line-soft bg-white",
        className,
      )}
    >
      <aside
        aria-label="Chats"
        className={cn(
          "flex w-full min-w-0 flex-col md:w-[300px] md:shrink-0 md:border-r md:border-line-soft lg:w-[340px]",
          selected && "hidden md:flex",
        )}
      >
        <ConversationList basePath={basePath} selected={selected} />
      </aside>
      <section className={cn("flex min-w-0 flex-1 flex-col", !selected && "hidden md:flex")}>{children}</section>
    </div>
  );
}

function ConversationList({ basePath, selected }: { basePath: string; selected: string | null }) {
  const { me } = useChatClient();
  const { data, isPending, refetch } = useConversations();
  const [search, setSearch] = useState("");
  const [composing, setComposing] = useState(false);
  const [dialog, setDialog] = useState<"blocked" | "rules" | null>(null);
  const blocked = useBlockedIds();
  const term = search.trim().toLowerCase();
  const chats = (data ?? []).filter(
    (c) => !term || c.name.toLowerCase().includes(term) || c.members.some((m) => m.name.toLowerCase().includes(term)),
  );

  return (
    <>
      <div className="flex flex-col gap-3 border-b border-line-soft px-4 pb-3 pt-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-ink">Messages</h1>
          <div className="flex items-center gap-1">
            <Button size="sm" onClick={() => setComposing(true)}>
              <PencilIcon />
              New
            </Button>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="More for messages">
                  <MoreVerticalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={4} className="min-w-[180px]">
                <DropdownMenuItem onSelect={() => setDialog("blocked")}>Blocked people</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setDialog("rules")}>Chat rules</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search chats"
            aria-label="Search chats"
            className="h-9 pl-9 text-[13.5px]"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {isPending ? (
          <div className="flex flex-col gap-1">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-[62px] rounded-xl" />
            ))}
          </div>
        ) : !data ? (
          <div className="p-2">
            <LoadError message="Your chats didn’t load." onRetry={() => refetch()} />
          </div>
        ) : chats.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary">
              <MessageIcon />
            </span>
            <p className="text-sm text-ink-2">
              {term ? "No chats match that." : "Message a colleague, or start a group for your team."}
            </p>
            {term ? null : (
              <Button variant="outline" size="sm" onClick={() => setComposing(true)}>
                Start a chat
              </Button>
            )}
          </div>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {chats.map((chat) => (
              <li key={chat.id}>
                <ConversationRow
                  chat={chat}
                  me={me}
                  blocked={blocked}
                  href={`${basePath}/${chat.id}`}
                  active={chat.id === selected}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <NewChatDialog open={composing} onOpenChange={setComposing} basePath={basePath} />
      <BlockedPeopleDialog open={dialog === "blocked"} onOpenChange={(open) => setDialog(open ? "blocked" : null)} />
      <ChatRulesDialog open={dialog === "rules"} onOpenChange={(open) => setDialog(open ? "rules" : null)} />
    </>
  );
}

function ConversationRow({
  chat,
  me,
  blocked,
  href,
  active,
}: {
  chat: ChatSummary;
  me: string | null;
  blocked: Set<string>;
  href: string;
  active: boolean;
}) {
  const unread = chat.unread > 0 && !active;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-xl px-2.5 py-2.5 no-underline transition-colors",
        active ? "bg-tint" : "hover:bg-fill",
        focusRing,
      )}
    >
      <ChatAvatar chat={chat} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cn("truncate text-sm text-ink", unread ? "font-bold" : "font-semibold")}>{chat.name}</span>
          <span className={cn("shrink-0 text-xs tabular-nums", unread ? "font-semibold text-primary" : "text-ink-3")}>
            {listTime(chat.updatedAt)}
          </span>
        </span>
        <span className="mt-0.5 flex items-center gap-2">
          <span className={cn("min-w-0 flex-1 truncate text-[13px]", unread ? "font-medium text-ink" : "text-ink-3")}>
            {preview(chat, me, blocked)}
          </span>
          {chat.muted ? (
            <BellIcon aria-label="Muted" role="img" className="size-3.5 shrink-0 text-ink-3 opacity-60" />
          ) : null}
          {unread ? (
            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold tabular-nums text-white">
              <span className="sr-only">{chat.unread} unread</span>
              <span aria-hidden="true">{chat.unread > 99 ? "99+" : chat.unread}</span>
            </span>
          ) : null}
        </span>
      </span>
    </Link>
  );
}

/** The right-hand side before you pick a chat. */
export function ChatEmpty() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
        <MessageIcon />
      </span>
      <h2 className="font-display text-lg font-semibold text-ink">Your messages</h2>
      <p className="max-w-sm text-sm text-ink-2">
        Pick a chat, or start one. Only the people in a chat can read it.
      </p>
    </div>
  );
}

export function ChatPaneSkeleton() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-line-soft px-5 py-3.5">
        <Skeleton className="size-[38px] rounded-full" />
        <Skeleton className="h-5 w-40 rounded-md" />
      </div>
      <div className="flex flex-1 flex-col justify-end gap-3 p-5">
        <Skeleton className="h-10 w-1/2 rounded-2xl" />
        <Skeleton className="ml-auto h-10 w-2/5 rounded-2xl" />
        <Skeleton className="h-14 w-3/5 rounded-2xl" />
      </div>
    </div>
  );
}
