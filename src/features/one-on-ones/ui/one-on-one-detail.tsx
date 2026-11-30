"use client";

import { useEffect, useState } from "react";
import { format, parseISO, isValid } from "date-fns";
import { FiVideo } from "react-icons/fi";

import { cn } from "@/lib/utils";
import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { CalendarIcon, CheckIcon, LockIcon, PlusIcon, TargetIcon, TrashIcon } from "@/shared/ui/icons";
import { DateTimeInput } from "@/shared/ui/date-time-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import { Textarea } from "@/shared/ui/textarea";

import { personName, useMeeting, useMeetingActions, type Meeting } from "../api";

/** A meeting's time, or a dash if it can't be read, rather than failing the page. */
const meetingTime = (value: string | null | undefined, pattern: string) => {
  const date = value ? parseISO(value) : null;
  return date && isValid(date) ? format(date, pattern) : "–";
};

const NO_TASK = "none";

/** A note that saves when you leave the box. */
function SavedNote({
  id,
  initial,
  rows,
  disabled,
  onSave,
}: {
  id: string;
  initial: string;
  rows: number;
  disabled?: boolean;
  onSave: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);
  useEffect(() => setValue(initial), [initial]);
  return (
    <Textarea
      id={id}
      aria-label="Notes"
      rows={rows}
      value={value}
      disabled={disabled}
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => {
        if (value !== initial) onSave(value);
      }}
    />
  );
}

function Agenda({ meeting, actions, closed }: { meeting: Meeting; actions: ReturnType<typeof useMeetingActions>; closed: boolean }) {
  const [text, setText] = useState("");
  const [goalId, setGoalId] = useState(NO_TASK);

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    const body = text.trim();
    if (!body) return;
    actions.addItem.mutate(
      { body, goalId: goalId === NO_TASK ? undefined : goalId },
      {
        onSuccess: () => {
          setText("");
          setGoalId(NO_TASK);
        },
      },
    );
  };

  return (
    <DashboardCard
      title="Agenda"
      description={meeting.myRole === "viewer" ? "What they plan to talk about." : "Either of you can add to this."}
    >
      {meeting.agenda.length === 0 ? <EmptyNote>Nothing on the agenda yet.</EmptyNote> : null}
      <ul className="flex flex-col gap-2.5">
        {meeting.agenda.map((item) => (
          <li key={item.id} className="flex items-start gap-3">
            <Checkbox
              className="mt-0.5"
              checked={item.isDone}
              disabled={closed}
              aria-label={`Mark “${item.body}” as done`}
              onCheckedChange={(checked) => actions.toggleItem.mutate({ itemId: item.id, isDone: checked === true })}
            />
            <div className="min-w-0 flex-1">
              <p className={cn("break-words text-sm text-ink", item.isDone && "text-ink-3 line-through")}>{item.body}</p>
              {item.goalTitle ? (
                <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-ink-3">
                  <TargetIcon aria-hidden className="size-3.5" />
                  {item.goalTitle}
                </p>
              ) : null}
            </div>
            {!closed && (item.mine || meeting.myRole === "manager") ? (
              <button
                type="button"
                aria-label={`Remove “${item.body}”`}
                onClick={() => actions.removeItem.mutate(item.id)}
                className={cn("rounded-md p-1 text-ink-3 hover:text-ink [&_svg]:size-4", focusRing)}
              >
                <TrashIcon />
              </button>
            ) : null}
          </li>
        ))}
      </ul>

      {closed ? null : (
        <form onSubmit={add} className="flex flex-col gap-2 border-t border-line-faint pt-4 sm:flex-row">
          <Input aria-label="New agenda item" placeholder="Add something to talk about" value={text} onChange={(event) => setText(event.target.value)} />
          {meeting.tasks.length ? (
            <Select value={goalId} onValueChange={setGoalId}>
              <SelectTrigger aria-label="Link a task" className="sm:w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_TASK}>No task</SelectItem>
                {meeting.tasks.map((task) => (
                  <SelectItem key={task.id} value={task.id}>
                    {task.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <Button type="submit" variant="outline" disabled={!text.trim() || actions.addItem.isPending}>
            <PlusIcon />
            Add
          </Button>
        </form>
      )}
    </DashboardCard>
  );
}

/** For the manager: move the meeting. The other person is told, and their invite updates. */
function ChangeTime({ meeting, actions }: { meeting: Meeting; actions: ReturnType<typeof useMeetingActions> }) {
  const [open, setOpen] = useState(false);
  const [when, setWhen] = useState("");

  const start = () => {
    const current = meeting.scheduledFor ? parseISO(meeting.scheduledFor) : null;
    setWhen(current && isValid(current) ? format(current, "yyyy-MM-dd'T'HH:mm") : "");
    setOpen(true);
  };
  const moved = when ? new Date(when) : null;
  const save = () => {
    if (!moved || !isValid(moved)) return;
    actions.update.mutate({ scheduledFor: moved.toISOString() }, { onSuccess: () => setOpen(false) });
  };

  return (
    <>
      <Button variant="outline" disabled={actions.update.isPending} onClick={start}>
        <CalendarIcon />
        Change time
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change the time</DialogTitle>
            <DialogDescription>
              We’ll tell {meeting.report?.name} and update the invite in their calendar.
            </DialogDescription>
          </DialogHeader>
          <DateTimeInput value={when} onChange={setWhen} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={actions.update.isPending}>
              Cancel
            </Button>
            <Button onClick={save} disabled={!moved || !isValid(moved)} isLoading={actions.update.isPending}>
              Save time
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function OneOnOneDetail({ id, selfService = false }: { id: string; selfService?: boolean }) {
  const { data: meeting, isPending, refetch } = useMeeting(id);
  const actions = useMeetingActions(id);
  const back = selfService ? "/ess/performance/one-on-ones" : "/dashboard/performance/one-on-ones";

  const other = meeting ? (meeting.myRole === "manager" ? meeting.report : meeting.manager) : null;
  // Someone overseeing it (HR, or above its lead) reads it; only the two change it.
  const viewer = meeting?.myRole === "viewer" || meeting?.canEdit === false;
  const closed = meeting?.status !== "scheduled" || viewer;

  return (
    <>
      <BackButton href={back} label="Back to 1-on-1s" className="mb-0" />
      {isPending ? (
        <Skeleton className="h-[320px] rounded-[20px]" />
      ) : !meeting ? (
        <LoadError message="This 1-on-1 didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          <PageHeader
            title={
              viewer
                ? `1-on-1: ${personName(meeting.manager?.name)} and ${personName(meeting.report?.name)}`
                : `1-on-1 with ${personName(other?.name)}`
            }
            description={`${meetingTime(meeting.scheduledFor, "EEEE d MMMM yyyy, HH:mm")}${
              meeting.durationMins ? ` · ${meeting.durationMins} min` : ""
            }`}
          >
            <StatusBadge status={meeting.status as StatusBadgeProps["status"]} />
            {meeting.meetingLink && meeting.status === "scheduled" && !viewer ? (
              <Button variant="outline" asChild>
                <a href={meeting.meetingLink} target="_blank" rel="noreferrer">
                  <FiVideo />
                  Join call
                </a>
              </Button>
            ) : null}
            {meeting.myRole === "manager" && meeting.status === "scheduled" ? (
              <>
                <ChangeTime meeting={meeting} actions={actions} />
                <Button variant="outline" disabled={actions.update.isPending} onClick={() => actions.update.mutate({ status: "cancelled" })}>
                  Cancel it
                </Button>
                <Button disabled={actions.update.isPending} onClick={() => actions.update.mutate({ status: "completed" })}>
                  <CheckIcon />
                  Mark as done
                </Button>
              </>
            ) : null}
          </PageHeader>

          {viewer ? (
            <p className="rounded-xl bg-subtle px-4 py-3 text-sm text-ink-2">
              You can read this 1-on-1. Only {meeting.manager?.name} and {meeting.report?.name} can change
              it, and their private notes stay with them.
            </p>
          ) : null}

          <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12">
            <div className="flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-8">
              <Agenda meeting={meeting} actions={actions} closed={closed} />
              <DashboardCard
                title="Shared notes"
                description={viewer ? "What they’ve both noted." : "You both see these. HR can read them too."}
              >
                {viewer ? (
                  meeting.sharedNotes.trim() ? (
                    <p className="whitespace-pre-wrap text-sm text-ink">{meeting.sharedNotes}</p>
                  ) : (
                    <EmptyNote>No shared notes yet.</EmptyNote>
                  )
                ) : (
                  <SavedNote
                    id="shared-notes"
                    initial={meeting.sharedNotes}
                    rows={6}
                    onSave={(sharedNotes) => actions.update.mutate({ sharedNotes })}
                  />
                )}
              </DashboardCard>
            </div>
            {viewer ? null : (
            <div className="flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-4">
              <DashboardCard
                title="Private notes"
                description="Only you can ever see these."
                action={<LockIcon aria-hidden className="size-4 text-ink-3" />}
              >
                <SavedNote
                  id="private-note"
                  initial={meeting.privateNote}
                  rows={8}
                  onSave={(body) => actions.savePrivateNote.mutate(body)}
                />
              </DashboardCard>
            </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
