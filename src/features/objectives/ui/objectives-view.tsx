"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { useToast } from "@/shared/hooks/use-toast";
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
import { TrashIcon, PlusIcon } from "@/shared/ui/icons";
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

function ObjectiveDialog({
  level,
  cycleId,
  parents,
  onClose,
}: {
  level: "company" | "team" | null;
  cycleId: string | null;
  parents: Objective[];
  onClose: () => void;
}) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [parent, setParent] = useState(NO_PARENT);

  useEffect(() => {
    setTitle("");
    setDescription("");
    setParent(NO_PARENT);
  }, [level]);

  const create = useMutation({
    mutationFn: () =>
      axios.post("/api/performance-objectives", {
        cycleId,
        level,
        title: title.trim(),
        description: description.trim() || undefined,
        parentId: parent === NO_PARENT ? undefined : parent,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["objectives"] });
      toast({ title: "Objective added", variant: "success" });
      onClose();
    },
    onError: (error) => toast({ title: extractErrorMessage(error), variant: "destructive" }),
  });

  return (
    <Dialog open={level !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{level === "company" ? "New company objective" : "New team objective"}</DialogTitle>
          <DialogDescription>Tasks link to this, and their progress rolls up.</DialogDescription>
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
          <Button variant="outline" onClick={onClose} disabled={create.isPending}>
            Cancel
          </Button>
          <Button onClick={() => create.mutate()} disabled={!title.trim() || !cycleId || create.isPending}>
            Add objective
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
        className="h-1.5 w-24 overflow-hidden rounded-full bg-[#EDF0F2] sm:w-32"
      >
        <span className="block h-1.5 rounded-full bg-[#1C8792]" style={{ width: `${objective.progress}%` }} />
      </span>
      <span className="w-9 text-right text-[13px] font-semibold tabular-nums text-ink">{objective.progress}%</span>
    </span>
  );
}

function ObjectiveRow({ objective, onArchive }: { objective: Objective; onArchive: (id: string) => void }) {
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
            actions={[{ label: "Archive", icon: TrashIcon, destructive: true, skipRowClick: true, onSelect: () => onArchive(objective.id) }]}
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
  const { toast } = useToast();
  const [cycleId, setCycleId] = useState<string | null>(null);
  const [creating, setCreating] = useState<"company" | "team" | null>(null);
  const { data, isPending, refetch } = useObjectives(cycleId);

  const archive = useMutation({
    mutationFn: (id: string) => axios.delete(`/api/performance-objectives/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["objectives"] }),
    onError: (error) => toast({ title: extractErrorMessage(error), variant: "destructive" }),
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
      <PageHeader title="Objectives" description="How everyone’s tasks add up to what the company is trying to do.">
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
          <Button variant={data.canCreateCompany ? "outline" : "default"} onClick={() => setCreating("team")}>
            <PlusIcon />
            Team objective
          </Button>
        ) : null}
        {data?.canCreateCompany ? (
          <Button onClick={() => setCreating("company")}>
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
              <ObjectiveRow objective={objective} onArchive={archive.mutate} />
              {childrenOf.get(objective.id)?.length ? (
                <ul className="flex flex-col gap-4 border-l-2 border-primary-soft pl-4">
                  {childrenOf.get(objective.id)!.map((child) => (
                    <li key={child.id}>
                      <ObjectiveRow objective={child} onArchive={archive.mutate} />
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
                    <ObjectiveRow objective={objective} onArchive={archive.mutate} />
                  </li>
                ))}
              </ul>
            </DashboardCard>
          ) : null}
        </>
      )}

      <ObjectiveDialog level={creating} cycleId={data?.cycleId ?? null} parents={company} onClose={() => setCreating(null)} />
    </>
  );
}
