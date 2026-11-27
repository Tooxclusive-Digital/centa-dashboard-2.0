"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";
import { extractErrorMessage } from "@/shared/utils/errorHandler";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { PlusIcon, TrashIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import type {
  OffboardingDetail,
  OffboardingTask,
} from "@/types/offboarding/offboarding.type";

import { daysUntil, DUE_OPTIONS, formatDate } from "./offboarding-dates";

const OWNERS = [
  { value: "hr", label: "HR" },
  { value: "manager", label: "Line manager" },
] as const;

/** The offboarding's tasks, grouped by who does them. */
export function OffboardingTasks({ offboarding }: { offboarding: OffboardingDetail }) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const key = ["offboarding", offboarding.id];
  const editable = offboarding.status !== "pending";

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: key });
    queryClient.invalidateQueries({ queryKey: ["offboarding-sessions"] });
  };

  const fail = (title: string, error: unknown) =>
    toast({ title, description: extractErrorMessage(error), variant: "destructive" });

  // Ticks show at once; a failed save puts the box back. A load already
  // under way is cancelled first, so it can't land on top of the tick.
  const toggle = async (task: OffboardingTask, completed: boolean) => {
    await queryClient.cancelQueries({ queryKey: key });
    queryClient.setQueryData<OffboardingDetail>(key, (old) =>
      old
        ? {
            ...old,
            checklist: old.checklist.map((t) =>
              t.id === task.id ? { ...t, completed } : t,
            ),
          }
        : old,
    );
    try {
      await axios.patch(`/api/offboarding/checklist/${task.id}`, { completed });
    } catch (error) {
      fail("That task wasn’t saved", error);
    }
    refresh();
  };

  const remove = async (task: OffboardingTask) => {
    try {
      await axios.delete(`/api/offboarding/${offboarding.id}/checklist/${task.id}`);
      refresh();
      return true;
    } catch (error) {
      fail("That task wasn’t removed", error);
      return false;
    }
  };

  const managerName = offboarding.employee.manager?.name;
  const groups = OWNERS.map((owner) => ({
    ...owner,
    heading:
      owner.value === "manager"
        ? managerName
          ? `Line manager · ${managerName}`
          : "Line manager · none set, so HR does these"
        : "HR",
    tasks: offboarding.checklist.filter((t) => t.assignee === owner.value),
  })).filter((g) => g.tasks.length > 0);

  const done = offboarding.progress.completed;
  const total = offboarding.progress.total;

  return (
    <DashboardCard
      title="Tasks"
      description={
        total
          ? `${done} of ${total} done. Ticking the last one doesn’t end their employment; that happens after their last day.`
          : undefined
      }
    >
      {total === 0 ? (
        <EmptyNote>No tasks yet.</EmptyNote>
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map((group) => (
            <section key={group.value} aria-label={group.heading} className="flex flex-col gap-1">
              <h3 className="text-[13px] font-semibold uppercase tracking-[0.04em] text-ink-3">
                {group.heading}
              </h3>
              <ul className="flex flex-col">
                {group.tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    editable={editable}
                    onToggle={(completed) => toggle(task, completed)}
                    onRemove={() => remove(task)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {editable ? <AddTask offboardingId={offboarding.id} onAdded={refresh} /> : null}
    </DashboardCard>
  );
}

function TaskRow({
  task,
  editable,
  onToggle,
  onRemove,
}: {
  task: OffboardingTask;
  editable: boolean;
  onToggle: (completed: boolean) => void;
  onRemove: () => Promise<boolean>;
}) {
  const days = daysUntil(task.dueDate);
  const overdue = !task.completed && days < 0;
  const id = `task-${task.id}`;

  return (
    <li className="group flex items-start gap-3 border-t border-line-faint py-3 first:border-t-0">
      <Checkbox
        id={id}
        className="mt-0.5"
        checked={task.completed}
        disabled={!editable}
        onCheckedChange={(checked) => onToggle(checked === true)}
      />
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className={cn(
            "block cursor-pointer text-[15px] font-medium text-ink",
            task.completed && "text-ink-3 line-through decoration-line-strong",
          )}
        >
          {task.name}
        </label>
        {task.description ? (
          <p className="mt-0.5 text-[13px] text-ink-3">{task.description}</p>
        ) : null}
        <p className="mt-1 text-[13px]">
          {task.completed ? (
            <span className="text-ink-3">
              Done{task.completedBy ? ` by ${task.completedBy.name}` : ""}
              {task.completedAt ? ` · ${formatDate(task.completedAt)}` : ""}
            </span>
          ) : overdue ? (
            <span className="font-semibold text-danger-ink">
              Overdue · was due {formatDate(task.dueDate)}
            </span>
          ) : (
            <span className="text-ink-2">
              Due {days === 0 ? "today" : formatDate(task.dueDate)}
            </span>
          )}
        </p>
      </div>
      {editable ? (
        <ConfirmDialog
          title="Remove this task?"
          description={`“${task.name}” comes off this offboarding only. The checklist in settings stays as it is.`}
          confirmLabel="Remove"
          onConfirm={onRemove}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove ${task.name}`}
              className="text-ink-3 opacity-0 transition-opacity hover:text-danger focus-visible:opacity-100 group-hover:opacity-100 max-md:opacity-100"
            >
              <TrashIcon />
            </Button>
          }
        />
      ) : null}
    </li>
  );
}

function AddTask({ offboardingId, onAdded }: { offboardingId: string; onAdded: () => void }) {
  const axios = useAxiosAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [assignee, setAssignee] = useState<"hr" | "manager">("hr");
  const [due, setDue] = useState("last");
  const [saving, setSaving] = useState(false);

  if (!open) {
    return (
      <Button variant="outline" className="self-start" onClick={() => setOpen(true)}>
        <PlusIcon />
        Add a task
      </Button>
    );
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await axios.post(`/api/offboarding/${offboardingId}/checklist`, {
        name: name.trim(),
        assignee,
        dueOffsetDays: due === "last" ? null : Number(due),
      });
      setName("");
      setOpen(false);
      onAdded();
    } catch (error) {
      toast({
        title: "That task wasn’t added",
        description: extractErrorMessage(error),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={save}
      className="flex flex-col gap-3 rounded-2xl border border-line-soft bg-subtle p-4"
    >
      <Input
        autoFocus
        aria-label="Task"
        placeholder="e.g. Hand over supplier contacts"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select value={assignee} onValueChange={(v) => setAssignee(v as "hr" | "manager")}>
          <SelectTrigger aria-label="Who does it">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OWNERS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={due} onValueChange={setDue}>
          <SelectTrigger aria-label="When it’s due">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DUE_OPTIONS.map((o) => (
              <SelectItem key={o.label} value={o.value === null ? "last" : String(o.value)}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex gap-2.5">
        <Button type="submit" isLoading={saving} disabled={!name.trim()}>
          Add task
        </Button>
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
