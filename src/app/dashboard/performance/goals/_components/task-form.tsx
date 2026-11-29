"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useObjectives } from "@/features/objectives/ui/objectives-view";
import { safeBack } from "@/shared/utils/safe-back";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";

import { KPI_UNIT_LABELS, formatKpiValue, type KpiUnit } from "@/features/kpis/kpi";
import { useReport } from "@/features/reports/hooks/use-report";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { DateInput } from "@/shared/ui/date-input";
import { EmployeeSingleSelect } from "@/shared/ui/employee-single-select";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { FormPage, FormPageFallback } from "@/shared/ui/form-page";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";

import type { TaskDetail } from "./detail/types";

const FORM_ID = "task-form";
const REFETCH = "goals goals-counts goal performance-overview";

type Cycle = { id: string; name: string; startDate: string; endDate: string };
type Group = { id: string; name: string };

const day = z.string().optional().nullable();

/** By progress (a percentage), or against a target figure: a KPI. */
const kpiShape = {
  measure: z.enum(["progress", "target"]),
  kpiUnit: z.enum(["currency", "percent", "number"]),
  kpiDirection: z.enum(["increase", "decrease"]),
  kpiStart: z.string().optional().nullable(),
  kpiTarget: z.string().optional().nullable(),
};

type KpiFields = {
  measure?: "progress" | "target";
  kpiDirection?: "increase" | "decrease";
  kpiStart?: string | null;
  kpiTarget?: string | null;
};

function checkKpi(data: KpiFields, ctx: z.RefinementCtx) {
  if (data.measure !== "target") return;
  const target = Number(data.kpiTarget);
  const start = data.kpiStart ? Number(data.kpiStart) : 0;
  if (!data.kpiTarget || !Number.isFinite(target)) {
    ctx.addIssue({ code: "custom", path: ["kpiTarget"], message: "Set a target" });
  } else if (!Number.isFinite(start)) {
    ctx.addIssue({ code: "custom", path: ["kpiStart"], message: "Enter a number" });
  } else if (data.kpiDirection === "decrease" ? target >= start : target <= start) {
    ctx.addIssue({
      code: "custom",
      path: ["kpiTarget"],
      message:
        data.kpiDirection === "decrease"
          ? "Lower is better, so set it below the starting value"
          : "Set it above the starting value",
    });
  }
}

/** HR and managers: a cycle or both dates, and exactly one owner. */
const adminSchema = z
  .object({
    title: z.string().trim().min(1, "Add a title"),
    description: z.string().optional(),
    cycleId: z.string().uuid().optional().nullable(),
    startDate: day,
    dueDate: day,
    ownerType: z.enum(["employee", "group"]),
    employeeId: z.string().uuid().optional().nullable(),
    groupId: z.string().uuid().optional().nullable(),
    sharing: z.enum(["shared", "copies"]),
    objectiveId: z.string().optional().nullable(),
    status: z.enum(["draft", "active"]),
    weight: z.coerce.number().int().min(0, "0 to 100").max(100, "0 to 100").optional().nullable(),
    isRecurring: z.boolean(),
    ...kpiShape,
  })
  .superRefine((data, ctx) => {
    checkKpi(data, ctx);
    if (!data.cycleId) {
      if (!data.startDate) ctx.addIssue({ code: "custom", path: ["startDate"], message: "Choose a cycle or a start date" });
      if (!data.dueDate) ctx.addIssue({ code: "custom", path: ["dueDate"], message: "Choose a cycle or a due date" });
    }
    if (data.ownerType === "employee" && !data.employeeId) {
      ctx.addIssue({ code: "custom", path: ["employeeId"], message: "Choose who owns it" });
    }
    if (data.ownerType === "group" && !data.groupId) {
      ctx.addIssue({ code: "custom", path: ["groupId"], message: "Choose a team" });
    }
  });

/** Employees: their own task, so only what, how it's measured and when. */
const selfSchema = z
  .object({
    title: z.string().trim().min(1, "Add a title"),
    description: z.string().optional(),
    startDate: z.string().min(1, "Add a start date"),
    dueDate: z.string().min(1, "Add a due date"),
    objectiveId: z.string().optional().nullable(),
    // Set when a portal manager assigns a task to someone under them.
    employeeId: z.string().uuid().optional().nullable(),
    ...kpiShape,
  })
  .superRefine(checkKpi);

type AdminValues = z.infer<typeof adminSchema>;
type Values = Partial<AdminValues> & z.infer<typeof selfSchema>;

const toDay = (value?: string | null) => (value ? value.slice(0, 10) : null);

const NO_OBJECTIVE = "none";
const objectiveValue = (value?: string | null) => (value && value !== NO_OBJECTIVE ? value : null);

const cycleIdForObjectives = (task?: TaskDetail) => task?.cycleId ?? null;

function TaskForm({ task, selfService }: { task?: TaskDetail; selfService: boolean }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [error, setError] = useState<string | null>(null);
  const editing = Boolean(task);
  const base = selfService ? "/ess/performance/goals" : "/dashboard/performance/goals";
  const params = useSearchParams();
  const assignTo = editing ? null : params.get("employeeId");
  const assigning = selfService && Boolean(assignTo);
  const backHref = safeBack(params.get("back"), task ? `${base}/${task.id}` : base);

  const form = useForm<Values>({
    resolver: (selfService ? zodResolver(selfSchema) : zodResolver(adminSchema)) as never,
    mode: "onTouched",
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      startDate: toDay(task?.startDate) ?? "",
      dueDate: toDay(task?.dueDate) ?? "",
      cycleId: task?.cycleId ?? null,
      ownerType: (task as { groupId?: string | null } | undefined)?.groupId ? "group" : "employee",
      employeeId: task?.employeeId ?? assignTo ?? null,
      groupId: (task as { groupId?: string | null } | undefined)?.groupId ?? null,
      sharing: "shared",
      objectiveId: (task as { objectiveId?: string | null } | undefined)?.objectiveId ?? NO_OBJECTIVE,
      status: task?.status === "draft" ? "draft" : "active",
      weight: task?.weight ?? null,
      isRecurring: Boolean(task?.isRecurring),
      // The KPIs page opens the form with a target figure chosen.
      measure: task?.kpi || (!task && params.get("measure") === "target") ? "target" : "progress",
      kpiUnit: task?.kpi?.unit ?? "currency",
      kpiDirection: task?.kpi?.direction ?? "increase",
      kpiStart: task?.kpi ? String(task.kpi.start) : "",
      kpiTarget: task?.kpi ? String(task.kpi.target) : "",
    },
  });

  // Once their task is agreed, the measure is the manager's to change.
  const kpiLocked =
    editing &&
    selfService &&
    task?.employeeId === session?.employeeId &&
    !["draft", "pending_approval"].includes(task?.status ?? "");

  // Only HR and managers pick a cycle or a team.
  const axios = useAxiosAuth();
  const optionsEnabled = Boolean(session?.backendTokens?.accessToken) && !selfService;
  const cycles = useQuery<Cycle[]>({
    queryKey: ["performance-cycles"],
    enabled: optionsEnabled,
    queryFn: async () => (await axios.get("/api/performance-cycle")).data.data,
  });
  const groups = useQuery<Group[]>({
    queryKey: ["employee-groups"],
    enabled: optionsEnabled,
    queryFn: async () => (await axios.get("/api/employee-groups")).data.data,
  });
  const objectives = useObjectives(cycleIdForObjectives(task));
  const cyclesById = useMemo(
    () => new Map((cycles.data ?? []).map((cycle) => [cycle.id, cycle])),
    [cycles.data],
  );

  // Picking a cycle fills its dates.
  const cycleId = form.watch("cycleId");
  useEffect(() => {
    const cycle = cycleId ? cyclesById.get(cycleId) : undefined;
    if (!cycle) return;
    form.setValue("startDate", toDay(cycle.startDate) ?? "", { shouldValidate: true });
    form.setValue("dueDate", toDay(cycle.endDate) ?? "", { shouldValidate: true });
  }, [cycleId, cyclesById, form]);

  const create = useCreateMutation({
    endpoint: "/api/performance-goals",
    successMessage: "Task created",
    refetchKey: REFETCH,
  });
  const update = useUpdateMutation({
    endpoint: `/api/performance-goals/${task?.id}`,
    successMessage: "Changes saved",
    refetchKey: REFETCH,
  });

  const onSubmit = async (values: Values) => {
    setError(null);
    const kpi = kpiLocked
      ? {}
      : values.measure === "target"
        ? {
            kpiUnit: values.kpiUnit,
            kpiDirection: values.kpiDirection,
            kpiStart: values.kpiStart ? Number(values.kpiStart) : 0,
            kpiTarget: Number(values.kpiTarget),
          }
        : task?.kpi
          ? { kpiUnit: null }
          : {};
    const fields = selfService
      ? {
          title: values.title,
          description: values.description || null,
          startDate: values.startDate,
          dueDate: values.dueDate,
          ...(editing
            ? {}
            : {
                employeeId: assigning
                  ? (values.employeeId ?? assignTo)
                  : (session?.employeeId ?? session?.user?.id),
                status: "active",
              }),
          objectiveId: objectiveValue(values.objectiveId),
        }
      : {
          title: values.title,
          description: values.description || null,
          // With a cycle the server uses its dates.
          cycleId: values.cycleId ?? undefined,
          startDate: values.cycleId ? undefined : values.startDate || undefined,
          dueDate: values.cycleId ? undefined : values.dueDate || undefined,
          employeeId: values.ownerType === "employee" ? values.employeeId ?? null : null,
          groupId: values.ownerType === "group" ? values.groupId ?? null : null,
          ...(!editing && values.ownerType === "group" ? { sharing: values.sharing } : {}),
          status: values.status,
          weight: values.weight ?? null,
          objectiveId: objectiveValue(values.objectiveId),
          isRecurring: Boolean(values.isRecurring),
          ...(editing ? {} : { keyResults: [] }),
        };

    const payload = { ...fields, ...kpi };
    const saved = editing ? await update(payload, setError) : await create(payload, setError);
    if (saved) router.push(backHref);
  };

  const ownerType = form.watch("ownerType");
  const hasCycle = Boolean(cycleId);
  const measure = form.watch("measure");
  const kpiUnit = (form.watch("kpiUnit") ?? "currency") as KpiUnit;
  const kpiDirection = form.watch("kpiDirection");
  const preview = (value?: string | null) =>
    value && Number.isFinite(Number(value)) ? formatKpiValue(kpiUnit, Number(value)) : null;

  return (
    <FormPage
      backHref={backHref}
      backLabel={editing ? "Back to task" : "Back to tasks"}
      title={editing ? "Edit task" : "New task"}
      description={editing ? task?.title : undefined}
      formId={FORM_ID}
      submitLabel={editing ? "Save changes" : "Create task"}
      isSubmitting={form.formState.isSubmitting}
      error={error}
    >
      <Form {...form}>
        <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4 sm:gap-5">
          <DashboardCard title="Task">
            <div className="flex flex-col gap-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Title</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. Close Q3 supplier reviews" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} value={field.value ?? ""} className="min-h-28 resize-y" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </DashboardCard>

          <DashboardCard title="How it’s measured">
            <div className="flex flex-col gap-4">
              <FormField
                control={form.control}
                name="measure"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Measured by</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange} disabled={kpiLocked}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="progress">Progress, as a percentage</SelectItem>
                        <SelectItem value="target">A target figure (KPI)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      {kpiLocked
                        ? "Your manager sets how this task is measured."
                        : measure === "target"
                          ? "Check-ins log the figure so far, such as sales to date. Progress follows from it."
                          : "Check-ins say how far along it is."}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {measure === "target" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="kpiUnit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required>Unit</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange} disabled={kpiLocked}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {(Object.keys(KPI_UNIT_LABELS) as KpiUnit[]).map((unit) => (
                              <SelectItem key={unit} value={unit}>
                                {KPI_UNIT_LABELS[unit]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="kpiDirection"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required>Better is</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange} disabled={kpiLocked}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="increase">Higher, such as sales</SelectItem>
                            <SelectItem value="decrease">Lower, such as cost per hire</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {(["kpiStart", "kpiTarget"] as const).map((name) => (
                    <FormField
                      key={name}
                      control={form.control}
                      name={name}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required={name === "kpiTarget"}>
                            {name === "kpiStart" ? "Starting value" : "Target"}
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              inputMode="decimal"
                              step="any"
                              {...field}
                              value={field.value ?? ""}
                              disabled={kpiLocked}
                              placeholder={name === "kpiStart" ? "0" : kpiDirection === "decrease" ? "e.g. 200000" : "e.g. 10000000"}
                            />
                          </FormControl>
                          <FormDescription>
                            {preview(field.value) ??
                              (name === "kpiStart" ? "Where it stands today. Leave empty for 0." : "Where it should be by the due date.")}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          </DashboardCard>

          {assigning ? (
            <DashboardCard title="Who it’s for">
              <EmployeeSingleSelect name="employeeId" label="Employee" required scope="team" />
            </DashboardCard>
          ) : null}

          {selfService ? null : (
            <DashboardCard title="Owner" description="One person, or a whole team.">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="ownerType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Owned by</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange} disabled={editing}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="employee">An employee</SelectItem>
                          <SelectItem value="group">A team</SelectItem>
                        </SelectContent>
                      </Select>
                      {editing ? <FormDescription>Can’t be changed after creating.</FormDescription> : null}
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {ownerType === "group" ? (
                  <FormField
                    control={form.control}
                    name="groupId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required>Team</FormLabel>
                        <Select
                          value={field.value ?? ""}
                          onValueChange={(value) => field.onChange(value || null)}
                          disabled={groups.isPending}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Choose a team" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {(groups.data ?? []).map((group) => (
                              <SelectItem key={group.id} value={group.id}>
                                {group.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : (
                  // Managers see their own people; HR sees everyone.
                  <EmployeeSingleSelect name="employeeId" label="Employee" required scope="team" />
                )}
                {ownerType === "group" && !editing ? (
                  <FormField
                    control={form.control}
                    name="sharing"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel required>How the team works on it</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="shared">One shared task</SelectItem>
                            <SelectItem value="copies">A separate copy for each person</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          {form.watch("sharing") === "shared"
                            ? "Everyone sees the same progress and comments. Reviews rate the team’s result and each person’s part."
                            : "Each person tracks their own progress and is rated on their own."}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : null}
              </div>
            </DashboardCard>
          )}

          {objectives.data?.objectives.length ? (
            <DashboardCard title="Contributes to" description="Progress on this task rolls up to the objective.">
              <FormField
                control={form.control}
                name="objectiveId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Objective</FormLabel>
                    <Select value={field.value ?? NO_OBJECTIVE} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NO_OBJECTIVE}>None</SelectItem>
                        {objectives.data.objectives.map((objective) => (
                          <SelectItem key={objective.id} value={objective.id}>
                            {objective.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </DashboardCard>
          ) : null}

          <DashboardCard title="Timing">
            <div className="flex flex-col gap-4">
              {selfService ? null : (
                <FormField
                  control={form.control}
                  name="cycleId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Review cycle</FormLabel>
                      <Select
                        value={field.value ?? "none"}
                        onValueChange={(value) => field.onChange(value === "none" ? null : value)}
                        disabled={cycles.isPending}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="No cycle" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">No cycle: set the dates</SelectItem>
                          {(cycles.data ?? []).map((cycle) => (
                            <SelectItem key={cycle.id} value={cycle.id}>
                              {cycle.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>A cycle sets the dates for you.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(["startDate", "dueDate"] as const).map((name) => (
                  <FormField
                    key={name}
                    control={form.control}
                    name={name}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel required={selfService || !hasCycle}>
                          {name === "startDate" ? "Start date" : "Due date"}
                        </FormLabel>
                        <FormControl>
                          <DateInput value={field.value ?? ""} onChange={field.onChange} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
              </div>
              {selfService ? null : (
                <FormField
                  control={form.control}
                  name="isRecurring"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between gap-4 rounded-xl border border-line-soft px-4 py-3">
                      <div>
                        <FormLabel>Repeat each cycle</FormLabel>
                        <FormDescription>Rolls over into the next cycle when this one ends.</FormDescription>
                      </div>
                      <FormControl>
                        <Switch checked={Boolean(field.value)} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              )}
            </div>
          </DashboardCard>

          {selfService ? null : (
            <DashboardCard title="Tracking">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="weight"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Weight</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={100}
                          {...field}
                          value={field.value ?? ""}
                          placeholder="0 to 100"
                        />
                      </FormControl>
                      <FormDescription>How much it counts in the review.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="draft">Draft</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>Drafts aren’t shown to the owner yet.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </DashboardCard>
          )}
        </form>
      </Form>
    </FormPage>
  );
}

function EditTask({ id, selfService }: { id: string; selfService: boolean }) {
  const base = selfService ? "/ess/performance/goals" : "/dashboard/performance/goals";
  const { data, isPending, refetch } = useReport<TaskDetail>(["goal", id], `/api/performance-goals/${id}`);

  if (!data) {
    return (
      <FormPageFallback
        backHref={`${base}/${id}`}
        backLabel="Back to task"
        isPending={isPending}
        message="This task didn’t load."
        onRetry={() => refetch()}
      />
    );
  }
  return <TaskForm key={data.id} task={data} selfService={selfService} />;
}

/** /new and /[id]/edit for tasks, in the dashboard and the employee portal. */
export function TaskFormPage({ id, selfService = false }: { id?: string; selfService?: boolean }) {
  return (
    <Suspense fallback={null}>
      {id ? <EditTask id={id} selfService={selfService} /> : <TaskForm selfService={selfService} />}
    </Suspense>
  );
}
