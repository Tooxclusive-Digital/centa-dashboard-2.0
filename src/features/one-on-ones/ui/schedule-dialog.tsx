"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";

import { Button } from "@/shared/ui/button";
import { DateTimeInput } from "@/shared/ui/date-time-input";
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

import { useCreateMeeting } from "../api";

/** Book a one-to-one with someone under you, then open it. */
export function ScheduleOneOnOneDialog({
  open,
  onOpenChange,
  employeeId,
  basePath,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeId?: string;
  basePath: string;
}) {
  const router = useRouter();
  const create = useCreateMeeting();
  const [person, setPerson] = useState<string | undefined>(employeeId);
  const [when, setWhen] = useState("");

  useEffect(() => {
    if (!open) return;
    setPerson(employeeId);
    setWhen(format(new Date(Date.now() + 86_400_000), "yyyy-MM-dd'T'09:00"));
  }, [open, employeeId]);

  const submit = () =>
    create.mutate(
      { reportEmployeeId: person as string, scheduledFor: new Date(when).toISOString() },
      {
        onSuccess: ({ id }) => {
          onOpenChange(false);
          router.push(`${basePath}/${id}`);
        },
      },
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Schedule a one-to-one</DialogTitle>
          <DialogDescription>Anything left open from your last one carries over.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>With</Label>
            <EmployeeCombobox value={person} onChange={setPerson} allowAddNew={false} scope="team" placeholder="Choose a person" />
          </div>
          <div className="flex flex-col gap-2">
            <Label>When</Label>
            <DateTimeInput value={when} onChange={setWhen} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={create.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!person || !when || create.isPending}>
            Schedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
