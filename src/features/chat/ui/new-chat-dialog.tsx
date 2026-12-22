"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

import { type ChatPerson, type ChatSummary, chatKeys, refreshChat, useChatAction } from "../api";
import { PeoplePicker } from "./people-picker";
import { useRulesGate } from "./rules-dialog";

/**
 * One person opens your chat with them; two or more make a group, which
 * needs a name. Mounted on each open, so it starts empty.
 */
export function NewChatDialog({
  open,
  onOpenChange,
  basePath,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  basePath: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {open ? <NewChatForm basePath={basePath} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function NewChatForm({ basePath, onClose }: { basePath: string; onClose: () => void }) {
  const router = useRouter();
  const qc = useQueryClient();
  const run = useChatAction();
  const [people, setPeople] = useState<ChatPerson[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isGroup = people.length > 1;
  const rules = useRulesGate();

  const submit = () => {
    setError(null);
    if (!people.length) return setError("Choose who to message.");
    if (isGroup && !name.trim()) return setError("Give the group a name.");
    // A group's name is the first thing people read from you.
    if (isGroup) void rules.ask(() => void start());
    else void start();
  };

  const start = async () => {
    setBusy(true);
    const chat = await run<ChatSummary>(
      (api) =>
        isGroup
          ? api.post("/api/chat/conversations/group", { name: name.trim(), userIds: people.map((p) => p.userId) })
          : api.post("/api/chat/conversations/direct", { userId: people[0].userId }),
      isGroup ? "Group not created" : "Chat not started",
    );
    setBusy(false);
    if (!chat) return;
    qc.setQueryData(chatKeys.conversation(chat.id), chat);
    refreshChat(qc);
    onClose();
    router.push(`${basePath}/${chat.id}`);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>New message</DialogTitle>
        <DialogDescription>Choose one person to chat with, or several to start a group.</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4 pt-2">
        <PeoplePicker selected={people} onChange={setPeople} autoFocus />
        {isGroup ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="group-name">Group name</Label>
            <Input
              id="group-name"
              value={name}
              maxLength={80}
              onChange={(event) => setName(event.target.value)}
              placeholder="For example, Month-end close"
            />
          </div>
        ) : null}
        {error ? <p className="text-sm text-danger-ink">{error}</p> : null}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={submit} isLoading={busy} disabled={!people.length}>
          {isGroup ? "Create group" : "Start chat"}
        </Button>
      </DialogFooter>
      {rules.dialog}
    </>
  );
}
