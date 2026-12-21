"use client";

import { addDays, format } from "date-fns";
import { useEffect, useRef } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { DateInput } from "@/shared/ui/date-input";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { EmployeeMultiSelect } from "@/shared/ui/employee-multi-select";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

import { type AssignInput, type Audience, useAssignCourses, useAudience } from "../api";
import { coursesLabel, peopleLabel } from "../format";

type FormValues = {
  audience: AssignInput["audience"];
  jobRoleIds: string[];
  employeeIds: string[];
  /** Days, or "date" for one they choose. */
  due: string;
  dueOn: string;
  remind: boolean;
  askAgain: boolean;
};

const DUE_DAYS = [7, 14, 30];

const blank = (): FormValues => ({
  audience: "roles",
  jobRoleIds: [],
  employeeIds: [],
  due: "14",
  dueOn: format(addDays(new Date(), 14), "yyyy-MM-dd"),
  remind: true,
  askAgain: true,
});

/** Job roles by title: "Sales" also finds "Sales Lead". */
const matching = (names: string[], roles: Audience["roles"]) =>
  roles
    .filter((role) => names.some((name) => role.title.toLowerCase().includes(name.toLowerCase())))
    .map((role) => role.id);

/** Gives courses to people: everyone, some job roles, or people by name. */
export function AssignForm({
  slugs,
  suggestedRoles = [],
  onAssigned,
}: {
  slugs: string[];
  /** Ticked to start with, if the company has them. */
  suggestedRoles?: string[];
  onAssigned?: () => void;
}) {
  const { data: audience, isPending, refetch } = useAudience();
  const assign = useAssignCourses(slugs);
  const form = useForm<FormValues>({ defaultValues: blank() });
  // Every field has a value from the start.
  const values = useWatch({ control: form.control }) as FormValues;

  // Starts on the roles suggested, until someone changes them.
  const started = useRef(false);
  useEffect(() => {
    if (!audience || started.current) return;
    started.current = true;
    form.setValue("jobRoleIds", matching(suggestedRoles, audience.roles));
  }, [audience, suggestedRoles, form]);

  if (isPending) return <Skeleton className="h-[460px] rounded-xl" />;
  if (!audience) return <LoadError message="Assigning didn’t load." onRetry={() => refetch()} />;

  const them = slugs.length > 1 ? "them" : "it";
  const inRoles = audience.roles
    .filter((role) => values.jobRoleIds.includes(role.id))
    .reduce((sum, role) => sum + role.people, 0);
  const count = { everyone: audience.everyone, roles: inRoles, people: values.employeeIds.length }[values.audience];
  const chosen =
    values.audience === "everyone" ||
    (values.audience === "roles" ? values.jobRoleIds.length > 0 : values.employeeIds.length > 0);
  const dated = values.due !== "date" || Boolean(values.dueOn);

  const submit = form.handleSubmit((v) =>
    assign.mutate(
      {
        audience: v.audience,
        ...(v.audience === "roles" ? { jobRoleIds: v.jobRoleIds } : {}),
        ...(v.audience === "people" ? { employeeIds: v.employeeIds } : {}),
        ...(v.due === "date" ? { dueOn: v.dueOn } : { dueDays: Number(v.due) }),
        remind: v.remind,
        askAgain: v.askAgain,
      },
      {
        onSuccess: () => {
          // The people are done with; the rest stays for the next group.
          form.setValue("employeeIds", []);
          onAssigned?.();
        },
      },
    ),
  );

  const options: { value: FormValues["audience"]; label: string; hint: string }[] = [
    { value: "everyone", label: "Everyone", hint: peopleLabel(audience.everyone) },
    { value: "roles", label: "By job role", hint: values.audience === "roles" && chosen ? peopleLabel(inRoles) : "" },
    { value: "people", label: "People I choose", hint: "" },
  ];

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium text-ink">Who takes it</legend>
          {options.map((option) => {
            const on = values.audience === option.value;
            return (
              <div
                key={option.value}
                className={cn("rounded-xl border-[1.5px]", on ? "border-primary bg-tint" : "border-line")}
              >
                <label className="flex cursor-pointer items-center gap-3 px-3.5 py-3 text-sm font-medium text-ink">
                  <input
                    type="radio"
                    value={option.value}
                    {...form.register("audience")}
                    className="size-4 shrink-0 accent-primary"
                  />
                  <span className="flex-1">{option.label}</span>
                  <span className="text-[13px] font-normal text-ink-3">{option.hint}</span>
                </label>
                {on && option.value === "roles" ? (
                  <RolePicker
                    roles={audience.roles}
                    value={values.jobRoleIds}
                    onChange={(ids) => form.setValue("jobRoleIds", ids)}
                  />
                ) : null}
                {on && option.value === "people" ? (
                  <EmployeeMultiSelect name="employeeIds" allowAddNew={false} className="px-3.5 pb-3.5" />
                ) : null}
              </div>
            );
          })}
          <p className="text-[13px] leading-relaxed text-ink-3">
            {values.audience === "people"
              ? `Only these people get ${them}.`
              : `New people who match get ${them} too, from their first day.`}
          </p>
        </fieldset>

        <div className="flex flex-col gap-2">
          <Label htmlFor="due">Finish within</Label>
          <Select value={values.due} onValueChange={(due) => form.setValue("due", due)}>
            <SelectTrigger id="due">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DUE_DAYS.map((days) => (
                <SelectItem key={days} value={String(days)}>
                  {days} days of getting it
                </SelectItem>
              ))}
              <SelectItem value="date">A date I choose</SelectItem>
            </SelectContent>
          </Select>
          {values.due === "date" ? (
            <DateInput value={values.dueOn} onChange={(dueOn) => form.setValue("dueOn", dueOn)} />
          ) : null}
        </div>

        <div>
          <SettingRow label="Send reminders" htmlFor="remind" hint="3 days before it’s due, and when it’s late">
            <Switch id="remind" checked={values.remind} onCheckedChange={(on) => form.setValue("remind", on)} />
          </SettingRow>
          <SettingRow
            label="Ask again when a lesson changes"
            htmlFor="ask-again"
            hint="Staff redo only the lesson that changed"
          >
            <Switch id="ask-again" checked={values.askAgain} onCheckedChange={(on) => form.setValue("askAgain", on)} />
          </SettingRow>
        </div>

        <Button type="submit" disabled={!chosen || !dated} isLoading={assign.isPending}>
          {chosen && count
            ? `Assign ${slugs.length > 1 ? `${coursesLabel(slugs.length)} ` : ""}to ${peopleLabel(count)}`
            : "Assign"}
        </Button>
      </form>
    </FormProvider>
  );
}

function RolePicker({
  roles,
  value,
  onChange,
}: {
  roles: Audience["roles"];
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  if (!roles.length) {
    return <p className="px-3.5 pb-3.5 text-[13px] text-ink-3">You have no job roles yet. Add them in People, Structure.</p>;
  }
  return (
    <ul aria-label="Job roles" className="max-h-60 overflow-y-auto border-t border-line-soft px-3.5 py-1.5">
      {roles.map((role) => (
        <li key={role.id}>
          <label className="flex cursor-pointer items-center gap-3 py-2 text-sm text-ink">
            <Checkbox
              checked={value.includes(role.id)}
              onCheckedChange={(on) => onChange(on ? [...value, role.id] : value.filter((id) => id !== role.id))}
            />
            <span className="min-w-0 flex-1">{role.title}</span>
            <span className="text-[13px] tabular-nums text-ink-3">{role.people}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}
