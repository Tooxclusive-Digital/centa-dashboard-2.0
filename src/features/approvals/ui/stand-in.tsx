"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";

import { Avatars } from "@/shared/ui/avatars";
import { Button } from "@/shared/ui/button";
import { DateInput } from "@/shared/ui/date-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { EmployeeCombobox } from "@/shared/ui/employee-combobox";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";

import { useDelegationActions, useDelegations } from "../hooks/use-approvals";
import type { Delegation } from "../types";

const short = (date: string) => format(parseISO(date), "d MMM");
const range = (row: Delegation) => `${short(row.startsOn)} to ${short(row.endsOn)}`;

/** "While I'm away, X approves for me." */
export function StandInDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { create } = useDelegationActions();
  const [person, setPerson] = useState<string | undefined>();
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!open) return;
    setPerson(undefined);
    setStartsOn(format(new Date(), "yyyy-MM-dd"));
    setEndsOn("");
    setNote("");
  }, [open]);

  const datesOk = Boolean(startsOn && endsOn && endsOn >= startsOn);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hand over approvals</DialogTitle>
          <DialogDescription>
            While you’re away, your stand-in can decide what’s waiting for you. You still can too.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>Stand-in</Label>
            <EmployeeCombobox value={person} onChange={setPerson} allowAddNew={false} placeholder="Choose a person" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label>From</Label>
              <DateInput value={startsOn} onChange={setStartsOn} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>To</Label>
              <DateInput value={endsOn} onChange={setEndsOn} />
            </div>
          </div>
          {startsOn && endsOn && !datesOk ? (
            <p className="text-[13px] text-danger">The end date is before the start date.</p>
          ) : null}
          <div className="flex flex-col gap-2">
            <Label htmlFor="stand-in-note">Note (optional)</Label>
            <Textarea id="stand-in-note" value={note} onChange={(event) => setNote(event.target.value)} rows={2} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={create.isPending}>
            Cancel
          </Button>
          <Button
            disabled={!person || !datesOk || create.isPending}
            onClick={() =>
              create.mutate(
                { delegateEmployeeId: person as string, startsOn, endsOn, note: note.trim() || undefined },
                { onSuccess: () => onOpenChange(false) },
              )
            }
          >
            Set stand-in
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Who's covering for you, and who you're covering for. Nothing when neither. */
export function StandInStrip() {
  const { data } = useDelegations();
  const { revoke } = useDelegationActions();
  if (!data || (!data.outgoing.length && !data.incoming.length)) return null;

  return (
    <ul className="flex flex-col gap-2">
      {data.outgoing.map((row) => (
        <li key={row.id} className="flex items-center gap-3 rounded-2xl border border-line-soft bg-white px-4 py-3">
          <Avatars name={row.person.name} src={row.person.avatarUrl ?? undefined} size="sm" />
          <p className="min-w-0 flex-1 text-sm text-ink-2">
            <span className="font-semibold capitalize text-ink">{row.person.name}</span> approves for you, {range(row)}
          </p>
          <Button variant="outline" size="sm" disabled={revoke.isPending} onClick={() => revoke.mutate(row.id)}>
            End
          </Button>
        </li>
      ))}
      {data.incoming.map((row) => (
        <li key={row.id} className="flex items-center gap-3 rounded-2xl border border-line-soft bg-white px-4 py-3">
          <Avatars name={row.person.name} src={row.person.avatarUrl ?? undefined} size="sm" />
          <p className="min-w-0 flex-1 text-sm text-ink-2">
            You’re standing in for <span className="font-semibold capitalize text-ink">{row.person.name}</span>,{" "}
            {range(row)}
          </p>
        </li>
      ))}
    </ul>
  );
}
