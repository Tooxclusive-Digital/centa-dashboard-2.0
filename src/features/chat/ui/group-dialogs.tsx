"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { PersonAvatar } from "@/shared/ui/person-avatar";

import { type ChatPerson, type ChatSummary, chatKeys, refreshChat, useChatAction, useChatClient } from "../api";
import { PeoplePicker } from "./people-picker";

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

  const submit = async () => {
    if (!name.trim()) return;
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
              if (event.key === "Enter") void submit();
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
      </DialogContent>
    </Dialog>
  );
}

export function AddPeopleDialog({
  chat,
  open,
  onOpenChange,
}: {
  chat: ChatSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {open ? <AddPeopleForm chat={chat} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function AddPeopleForm({ chat, onClose }: { chat: ChatSummary; onClose: () => void }) {
  const run = useChatAction();
  const save = useSaveSummary();
  const [people, setPeople] = useState<ChatPerson[]>([]);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!people.length) return;
    setBusy(true);
    const updated = await run<ChatSummary>(
      (api) => api.post(`/api/chat/conversations/${chat.id}/members`, { userIds: people.map((p) => p.userId) }),
      "People not added",
    );
    setBusy(false);
    if (updated) {
      save(updated);
      onClose();
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Add people</DialogTitle>
        <DialogDescription>They’ll see messages from when they join, not before.</DialogDescription>
      </DialogHeader>
      <div className="pt-2">
        <PeoplePicker selected={people} onChange={setPeople} exclude={chat.members.map((m) => m.userId)} autoFocus />
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={submit} isLoading={busy} disabled={!people.length}>
          {people.length > 1 ? `Add ${people.length} people` : "Add"}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Who's in the group; anyone in it can take someone out. */
export function GroupPeopleDialog({
  chat,
  open,
  onOpenChange,
  onAdd,
}: {
  chat: ChatSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: () => void;
}) {
  const { me } = useChatClient();
  const run = useChatAction();
  const save = useSaveSummary();
  const [removing, setRemoving] = useState<string | null>(null);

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
                  {member.role === "owner" ? "Started the group" : (member.jobRole ?? "")}
                </span>
              </span>
              {member.userId !== me ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => remove(member.userId)}
                  isLoading={removing === member.userId}
                  aria-label={`Remove ${member.name}`}
                >
                  Remove
                </Button>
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
