"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { DateInput } from "@/shared/ui/date-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import { Textarea } from "@/shared/ui/textarea";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

type Correction = {
  id: string;
  workDate: string;
  requestedClockIn: string | null;
  requestedClockOut: string | null;
  status: string;
  decisionNote: string | null;
};

const KEY = ["attendance-corrections", "mine"];

/** Ask your line manager to fix a day. */
export function RequestCorrectionButton() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [workDate, setWorkDate] = useState("");
  const [clockIn, setClockIn] = useState("");
  const [clockOut, setClockOut] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!open) return;
    setWorkDate(format(new Date(), "yyyy-MM-dd"));
    setClockIn("");
    setClockOut("");
    setReason("");
  }, [open]);

  const at = (time: string) => (time ? new Date(`${workDate}T${time}`).toISOString() : undefined);

  const submit = useMutation({
    mutationFn: () =>
      axios.post("/api/attendance-corrections", {
        workDate,
        clockIn: at(clockIn),
        clockOut: at(clockOut),
        reason: reason.trim(),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: KEY });
      toast.success("Sent to your manager");
      setOpen(false);
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  });

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Request a correction
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Request a correction</DialogTitle>
            <DialogDescription>Your line manager decides. Your timesheet changes once they approve.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>Day</Label>
              <DateInput value={workDate} onChange={setWorkDate} />
              <p className="text-[13px] text-ink-3">For a shift that ran past midnight, the day it started.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="correct-in">Clock-in</Label>
                <Input id="correct-in" type="time" value={clockIn} onChange={(event) => setClockIn(event.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="correct-out">Clock-out</Label>
                <Input id="correct-out" type="time" value={clockOut} onChange={(event) => setClockOut(event.target.value)} />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="correct-reason">Why</Label>
              <Textarea id="correct-reason" rows={2} value={reason} onChange={(event) => setReason(event.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={submit.isPending}>
              Cancel
            </Button>
            <Button onClick={() => submit.mutate()} disabled={!workDate || (!clockIn && !clockOut) || !reason.trim() || submit.isPending}>
              Send request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const time = (value: string | null) => (value ? format(parseISO(value), "HH:mm") : null);

/** Requests you've made. Hidden until there's one to show. */
export function MyCorrections() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data } = useQuery<Correction[]>({
    queryKey: KEY,
    enabled: Boolean(session?.backendTokens?.accessToken),
    queryFn: async () => (await axios.get("/api/attendance-corrections/mine")).data.data,
  });
  if (!data?.length) return null;

  return (
    <DashboardCard title="Your correction requests">
      <ul className="flex flex-col gap-3">
        {data.slice(0, 8).map((row) => (
          <li key={row.id} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">{format(parseISO(row.workDate), "EEE d MMM")}</p>
              <p className="text-[13px] text-ink-3">
                {[time(row.requestedClockIn) && `In ${time(row.requestedClockIn)}`, time(row.requestedClockOut) && `Out ${time(row.requestedClockOut)}`]
                  .filter(Boolean)
                  .join(" · ")}
                {row.decisionNote ? ` · ${row.decisionNote}` : ""}
              </p>
            </div>
            <StatusBadge status={row.status as StatusBadgeProps["status"]} />
          </li>
        ))}
      </ul>
    </DashboardCard>
  );
}
