"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { PersonAvatar } from "@/shared/ui/person-avatar";

import { type BlockedPerson, useBlockedPeople, useBlocking } from "../safety";

/** Everyone you've blocked, with a way back. */
export function BlockedPeopleDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data = [] } = useBlockedPeople();
  const { unblock } = useBlocking();
  const [busy, setBusy] = useState<string | null>(null);

  const undo = async (person: BlockedPerson) => {
    setBusy(person.userId);
    const done = await unblock(person.userId);
    setBusy(null);
    if (done) toast.success(`${person.firstName} is unblocked`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Blocked people</DialogTitle>
          <DialogDescription>
            {data.length
              ? "You can’t message each other directly. They haven’t been told."
              : "Nobody is blocked. To block someone, open your chat with them and choose Block from its menu."}
          </DialogDescription>
        </DialogHeader>
        {data.length ? (
          <ul className="-mx-2 flex max-h-[360px] flex-col overflow-y-auto pt-1">
            {data.map((person) => (
              <li key={person.userId} className="flex items-center gap-3 rounded-xl px-2 py-2">
                <PersonAvatar name={person.name} src={person.avatarUrl} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{person.name}</span>
                  <span className="block truncate text-[13px] text-ink-3">{person.jobRole ?? ""}</span>
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => undo(person)}
                  isLoading={busy === person.userId}
                  aria-label={`Unblock ${person.name}`}
                >
                  Unblock
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
