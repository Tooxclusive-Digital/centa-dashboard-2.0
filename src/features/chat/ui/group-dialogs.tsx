"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { MoreHorizontalIcon } from "@/shared/ui/icons";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { PersonAvatar } from "@/shared/ui/person-avatar";

import { type ChatPerson, type ChatSummary, chatKeys, refreshChat, useChatAction, useChatClient } from "../api";
import { useBlockedIds, useBlocking } from "../safety";
import { PeoplePicker } from "./people-picker";
import { useRulesGate } from "./rules-dialog";

function useSaveSummary() {
  const qc = useQueryClient();
  return (chat: ChatSummary) => {
    qc.setQueryData(chatKeys.conversation(chat.id), chat);
    refreshChat(qc);
    void qc.invalidateQueries({ queryKey: chatKeys.messages(chat.id) });
  };
}

export function RenameGroupDialog({
  chat,
  open,
  onOpenChange,
}: {
  chat: ChatSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const run = useChatAction();
  const save = useSaveSummary();
  const [name, setName] = useState(chat.name);
  const [busy, setBusy] = useState(false);
  const rules = useRulesGate();

  const submit = () => {
    if (name.trim()) void rules.ask(() => void rename());
  };

  const rename = async () => {
    setBusy(true);
    const updated = await run<ChatSummary>(
      (api) => api.patch(`/api/chat/conversations/${chat.id}`, { name: name.trim() }),
      "Group not renamed",
    );
    setBusy(false);
    if (updated) {
      save(updated);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Rename group</DialogTitle>
          <DialogDescription>Everyone in the group sees the new name.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2 pt-2">
          <Label htmlFor="rename-group">Group name</Label>
          <Input
            id="rename-group"
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") submit();
            }}
            autoFocus
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} isLoading={busy} disabled={!name.trim() || name.trim() === chat.name}>
            Save
          </Button>
        </DialogFooter>
        {rules.dialog}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Adds people to a group. In a direct chat it starts a new group instead,
 * with the other person and whoever you pick; the direct chat stays as it is.
 */
export function AddPeopleDialog({
  chat,
  basePath,
  open,
  onOpenChange,
}: {
  chat: ChatSummary;
  basePath: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {open ? <AddPeopleForm chat={chat} basePath={basePath} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function AddPeopleForm({ chat, basePath, onClose }: { chat: ChatSummary; basePath: string; onClose: () => void }) {
  const run = useChatAction();
  const save = useSaveSummary();
  const router = useRouter();
  const [people, setPeople] = useState<ChatPerson[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const direct = chat.kind === "direct";
  const rules = useRulesGate();

  const submit = () => {
    if (!people.length) return;
    if (direct && !name.trim()) return setError("Give the group a name.");
    if (direct) void rules.ask(() => void add());
    else void add();
  };

  const add = async () => {
    setBusy(true);
    const userIds = people.map((p) => p.userId);
    const updated = await run<ChatSummary>(
      (api) =>
        direct
          ? api.post("/api/chat/conversations/group", {
              name: name.trim(),
              userIds: [chat.other?.userId, ...userIds].filter(Boolean),
            })
          : api.post(`/api/chat/conversations/${chat.id}/members`, { userIds }),
      direct ? "Group not created" : "People not added",
    );
    setBusy(false);
    if (!updated) return;
    save(updated);
    onClose();
    if (direct) router.push(`${basePath}/${updated.id}`);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{direct ? "Start a group" : "Add people"}</DialogTitle>
        <DialogDescription>
          {direct
            ? `A new group with ${chat.other?.firstName ?? chat.name} and the people you add. This chat stays as it is.`
            : "They’ll see messages from when they join, not before."}
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4 pt-2">
        {direct ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="new-group-name">Group name</Label>
            <Input
              id="new-group-name"
              value={name}
              maxLength={80}
              placeholder="For example, Lagos office"
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "new-group-name-error" : undefined}
            />
            {error ? (
              <p id="new-group-name-error" className="text-[13px] text-danger-ink">
                {error}
              </p>
            ) : null}
          </div>
        ) : null}
        <PeoplePicker selected={people} onChange={setPeople} exclude={chat.members.map((m) => m.userId)} autoFocus />
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={submit} isLoading={busy} disabled={!people.length}>
          {direct ? "Start group" : people.length > 1 ? `Add ${people.length} people` : "Add"}
        </Button>
      </DialogFooter>
      {rules.dialog}
    </>
  );
}

/** Who's in the group; anyone in it can take someone out. */
export function GroupPeopleDialog({
  chat,
  open,
  onOpenChange,
  onAdd,
  onBlock,
  onReport,
}: {
  chat: ChatSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: () => void;
  onBlock: (person: ChatPerson) => void;
  onReport: (person: ChatPerson) => void;
}) {
  const { me } = useChatClient();
  const run = useChatAction();
  const save = useSaveSummary();
  const [removing, setRemoving] = useState<string | null>(null);
  const blockedIds = useBlockedIds();
  const { unblock } = useBlocking();

  const remove = async (userId: string) => {
    setRemoving(userId);
    const updated = await run<ChatSummary>(
      (api) => api.delete(`/api/chat/conversations/${chat.id}/members/${userId}`),
      "They weren’t removed",
    );
    setRemoving(null);
    if (updated) save(updated);
  };

  const members = [...chat.members].sort((a, b) =>
    a.userId === me ? -1 : b.userId === me ? 1 : a.name.localeCompare(b.name),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>People in this group</DialogTitle>
          <DialogDescription>
            {chat.members.length} {chat.members.length === 1 ? "person" : "people"}
          </DialogDescription>
        </DialogHeader>
        <ul className="-mx-2 flex max-h-[360px] flex-col overflow-y-auto pt-1">
          {members.map((member) => (
            <li key={member.userId} className="flex items-center gap-3 rounded-xl px-2 py-2">
              <PersonAvatar name={member.name} src={member.avatarUrl} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">
                  {member.name}
                  {member.userId === me ? <span className="font-normal text-ink-3"> (you)</span> : null}
                </span>
                <span className="block truncate text-[13px] text-ink-3">
                  {blockedIds.has(member.userId)
                    ? "Blocked"
                    : member.role === "owner"
                      ? "Started the group"
                      : (member.jobRole ?? "")}
                </span>
              </span>
              {member.userId !== me ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      isLoading={removing === member.userId}
                      aria-label={`Options for ${member.name}`}
                    >
                      <MoreHorizontalIcon />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" sideOffset={4} className="min-w-[180px]">
                    <DropdownMenuItem onSelect={() => remove(member.userId)}>Remove from the group</DropdownMenuItem>
                    {blockedIds.has(member.userId) ? (
                      <DropdownMenuItem onSelect={() => void unblock(member.userId)}>Unblock</DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem onSelect={() => onBlock(member)}>Block</DropdownMenuItem>
                    )}
                    <DropdownMenuItem className="text-danger-ink" onSelect={() => onReport(member)}>
                      Report to HR
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            onClick={() => {
              onOpenChange(false);
              onAdd();
            }}
          >
            Add people
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
