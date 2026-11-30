"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { BookingCalendarNote, BusyWarning } from "@/features/integrations/ui/booking-calendar";

import { useCreateMeeting } from "../api";

/** Book a 1-on-1 with someone under you, then open it. */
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
  const [minutes, setMinutes] = useState(30);
  const { data: session } = useSession();
  const start = when ? new Date(when) : null;

  useEffect(() => {
    if (!open) return;
    setPerson(employeeId);
    setWhen(format(new Date(Date.now() + 86_400_000), "yyyy-MM-dd'T'09:00"));
    setMinutes(30);
  }, [open, employeeId]);

  const submit = () =>
    create.mutate(
      {
        reportEmployeeId: person as string,
        scheduledFor: new Date(when).toISOString(),
        durationMins: minutes,
      },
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
          <DialogTitle>Schedule a 1-on-1</DialogTitle>
          <DialogDescription>Anything left open from your last one carries over.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>With</Label>
            <EmployeeCombobox value={person} onChange={setPerson} allowAddNew={false} scope="team" placeholder="Choose a person" />
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <div className="flex min-w-0 flex-col gap-2">
              <Label>When</Label>
              <DateTimeInput value={when} onChange={setWhen} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="one-on-one-length">Length</Label>
              <Select value={String(minutes)} onValueChange={(value) => setMinutes(Number(value))}>
                <SelectTrigger id="one-on-one-length" className="w-[104px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[15, 30, 45, 60, 90].map((m) => (
                    <SelectItem key={m} value={String(m)}>
                      {m < 60 ? `${m} min` : m === 60 ? "1 hour" : "1½ hours"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <BusyWarning
            userIds={session?.user?.id ? [session.user.id] : []}
            employeeIds={person ? [person] : []}
            start={start}
            minutes={minutes}
          />
          <BookingCalendarNote
            feature="oneOnOnes"
            fallback="They’ll get a calendar invite by email."
          />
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
