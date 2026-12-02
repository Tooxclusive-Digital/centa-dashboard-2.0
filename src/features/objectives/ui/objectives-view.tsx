"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { PencilIcon, PlusIcon, TrashIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { RowActions } from "@/shared/ui/row-actions";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

export type Objective = {
  id: string;
  parentId: string | null;
  level: "company" | "team";
  title: string;
  description: string | null;
  progress: number | null;
  taskCount: number;
  canEdit: boolean;
};

type Overview = {
  cycleId: string | null;
  cycles: { id: string; name: string }[];
  canCreateCompany: boolean;
  canCreateTeam: boolean;
  objectives: Objective[];
};

export function useObjectives(cycleId?: string | null) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery<Overview>({
    queryKey: ["objectives", cycleId ?? "current"],
    enabled: Boolean(session?.backendTokens?.accessToken),
    queryFn: async () =>
      (await axios.get("/api/performance-objectives", { params: cycleId ? { cycleId } : {} })).data.data,
  });
}

const NO_PARENT = "none";

/** What the dialog is for: a new objective at a level, or one to edit. */
type DialogTarget = { level: "company" | "team"; objective?: Objective };

/** Adds an objective, or edits one: its title, description and what it supports. */
function ObjectiveForm({
  target,
  cycleId,
  parents,
  onClose,
}: {
  target: DialogTarget;
  cycleId: string | null;
  parents: Objective[];
  onClose: () => void;
}) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { level, objective: editing } = target;
  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  // One that's since been archived no longer counts: shown as none.
  const [parent, setParent] = useState(() =>
    editing?.parentId && parents.some((option) => option.id === editing.parentId) ? editing.parentId : NO_PARENT,
  );
  const parentId = parent === NO_PARENT ? null : parent;

  const save = useMutation({
    mutationFn: () =>
      editing
        ? axios.patch(`/api/performance-objectives/${editing.id}`, {
            title: title.trim(),
            // Empty clears it.
            description: description.trim(),
            ...(level === "team" ? { parentId } : {}),
          })
        : axios.post("/api/performance-objectives", {
            cycleId,
            level,
            title: title.trim(),
            description: description.trim() || undefined,
            parentId: parentId ?? undefined,
          }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["objectives"] });
      toast.success(editing ? "Objective saved" : "Objective added");
      onClose();
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  });

  const kind = level === "company" ? "company objective" : "team objective";

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{editing ? `Edit ${kind}` : `New ${kind}`}</DialogTitle>
        <DialogDescription>
          {editing ? "Its tasks stay linked, and keep counting towards it." : "Tasks link to this, and their progress rolls up."}
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="objective-title">Title</Label>
          <Input id="objective-title" value={title} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="objective-description">Description (optional)</Label>
          <Textarea id="objective-description" rows={2} value={description} onChange={(event) => setDescription(event.target.value)} />
        </div>
        {level === "team" && parents.length ? (
          <div className="flex flex-col gap-2">
            <Label>Supports</Label>
            <Select value={parent} onValueChange={setParent}>
              <SelectTrigger aria-label="Company objective it supports">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_PARENT}>No company objective</SelectItem>
                {parents.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={save.isPending}>
          Cancel
        </Button>
        <Button onClick={() => save.mutate()} disabled={!title.trim() || (!editing && !cycleId) || save.isPending}>
          {editing ? "Save" : "Add objective"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function Progress({ objective }: { objective: Objective }) {
  if (objective.progress === null) return <span className="text-[13px] text-ink-3">No tasks linked yet</span>;
  return (
    <span className="flex items-center gap-2.5">
      <span
        role="progressbar"
        aria-label={`${objective.title} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={objective.progress}
        className="h-1.5 w-24 overflow-hidden rounded-full bg-fill sm:w-32"
      >
        <span className="block h-1.5 rounded-full bg-brand-core" style={{ width: `${objective.progress}%` }} />
      </span>
      <span className="w-9 text-right text-[13px] font-semibold tabular-nums text-ink">{objective.progress}%</span>
    </span>
  );
}

function ObjectiveRow({
  objective,
  onEdit,
  onArchive,
}: {
  objective: Objective;
  onEdit: (objective: Objective) => void;
  onArchive: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
      <div className="min-w-0">
        <p className="break-words text-sm font-semibold text-ink">{objective.title}</p>
        <p className="mt-0.5 text-[13px] text-ink-3">
          {objective.description ? `${objective.description} · ` : ""}
          {objective.taskCount} {objective.taskCount === 1 ? "task" : "tasks"}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Progress objective={objective} />
        {objective.canEdit ? (
          <RowActions
            actions={[
              { label: "Edit", icon: PencilIcon, onSelect: () => onEdit(objective) },
              { label: "Archive", icon: TrashIcon, destructive: true, skipRowClick: true, onSelect: () => onArchive(objective.id) },
            ]}
          />
        ) : null}
      </div>
    </div>
  );
}

/** Company objectives, the team objectives under them, and how far along each is. */
export function ObjectivesView() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const [cycleId, setCycleId] = useState<string | null>(null);
  // The last target stays while the dialog animates closed; the key gives
  // each opening a fresh form.
  const [dialog, setDialog] = useState<{ target: DialogTarget; key: number } | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const openDialog = (target: DialogTarget) => {
    setDialog((last) => ({ target, key: (last?.key ?? 0) + 1 }));
    setDialogOpen(true);
  };
  const edit = (objective: Objective) => openDialog({ level: objective.level, objective });
  const { data, isPending, refetch } = useObjectives(cycleId);

  const archive = useMutation({
    mutationFn: (id: string) => axios.delete(`/api/performance-objectives/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["objectives"] }),
    onError: (error) => toast.error(extractErrorMessage(error)),
  });

  const { company, childrenOf, unlinked } = useMemo(() => {
    const all = data?.objectives ?? [];
    const companyLevel = all.filter((o) => o.level === "company");
    const ids = new Set(companyLevel.map((o) => o.id));
    const map = new Map<string, Objective[]>();
    for (const objective of all) {
      if (objective.level === "team" && objective.parentId && ids.has(objective.parentId)) {
        map.set(objective.parentId, [...(map.get(objective.parentId) ?? []), objective]);
      }
    }
    return {
      company: companyLevel,
      childrenOf: map,
      unlinked: all.filter((o) => o.level === "team" && !(o.parentId && ids.has(o.parentId))),
    };
  }, [data]);

  return (
    <>
      <PageHeader title="Objectives">
        {data?.cycles.length ? (
          <Select value={data.cycleId ?? undefined} onValueChange={setCycleId}>
            <SelectTrigger aria-label="Cycle" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {data.cycles.map((cycle) => (
                <SelectItem key={cycle.id} value={cycle.id}>
                  {cycle.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        {data?.canCreateTeam ? (
          <Button variant={data.canCreateCompany ? "outline" : "default"} onClick={() => openDialog({ level: "team" })}>
            <PlusIcon />
            Team objective
          </Button>
        ) : null}
        {data?.canCreateCompany ? (
          <Button onClick={() => openDialog({ level: "company" })}>
            <PlusIcon />
            Company objective
          </Button>
        ) : null}
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[260px] rounded-[20px]" />
      ) : !data ? (
        <LoadError message="Objectives didn’t load." onRetry={() => refetch()} />
      ) : data.objectives.length === 0 ? (
        <DashboardCard title="No objectives yet">
          <EmptyNote>Add one, then link tasks to it from the task form.</EmptyNote>
        </DashboardCard>
      ) : (
        <>
          {company.map((objective) => (
            <DashboardCard key={objective.id} title="Company objective">
              <ObjectiveRow objective={objective} onEdit={edit} onArchive={archive.mutate} />
              {childrenOf.get(objective.id)?.length ? (
                <ul className="flex flex-col gap-4 border-l-2 border-primary-soft pl-4">
                  {childrenOf.get(objective.id)!.map((child) => (
                    <li key={child.id}>
                      <ObjectiveRow objective={child} onEdit={edit} onArchive={archive.mutate} />
                    </li>
                  ))}
                </ul>
              ) : null}
            </DashboardCard>
          ))}
          {unlinked.length ? (
            <DashboardCard title="Team objectives">
              <ul className="flex flex-col gap-4">
                {unlinked.map((objective) => (
                  <li key={objective.id}>
                    <ObjectiveRow objective={objective} onEdit={edit} onArchive={archive.mutate} />
                  </li>
                ))}
              </ul>
            </DashboardCard>
          ) : null}
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        {dialog ? (
          <ObjectiveForm
            key={dialog.key}
            target={dialog.target}
            cycleId={data?.cycleId ?? null}
            parents={company}
            onClose={() => setDialogOpen(false)}
          />
        ) : null}
      </Dialog>
    </>
  );
}
