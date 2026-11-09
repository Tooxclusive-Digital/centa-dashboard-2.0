"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { DashboardCard } from "@/shared/ui/dashboard-card";
import { FormPage } from "@/shared/ui/form-page";
import { SavedListInput } from "@/shared/ui/setting-controls";
import { Input } from "@/shared/ui/input";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormControl,
} from "@/shared/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";

import {
  benefitGroupSchema,
  type BenefitGroupFormValues,
} from "../schema/benefit-group.schema";
import { useEmployeeGroups } from "../hooks/use-employee-groups";

const LIST = "/dashboard/benefits";
const FORM_ID = "benefit-group-form";

interface BenefitGroupFormProps {
  defaultValues?: BenefitGroupFormValues;
  groupId?: string;
}

export function BenefitGroupForm({
  defaultValues,
  groupId,
}: BenefitGroupFormProps) {
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const { teams } = useEmployeeGroups(true);

  const form = useForm<BenefitGroupFormValues>({
    resolver: zodResolver(benefitGroupSchema),
    defaultValues: defaultValues ?? {
      name: "",
      teamId: "",
      description: "",
      rules: { onlyConfirmed: false, departments: [], employmentTypes: [] },
    },
  });

  const createGroup = useCreateMutation({
    endpoint: "/api/benefit-groups",
    successMessage: "Benefit group added",
    refetchKey: "benefit-groups",
    onSuccess: () => router.push(LIST),
    onError: setError,
  });

  const updateGroup = useUpdateMutation({
    endpoint: `/api/benefit-groups/${groupId}`,
    successMessage: "Benefit group updated",
    refetchKey: "benefit-groups",
    onSuccess: () => router.push(LIST),
    onError: setError,
  });

  const onSubmit = async (values: BenefitGroupFormValues) => {
    if (groupId) return updateGroup(values, setError);
    return createGroup(values, setError);
  };

  return (
    <FormPage
      backHref={LIST}
      backLabel="Back to benefits"
      title={groupId ? "Edit benefit group" : "New benefit group"}
      description="Who a set of benefit plans applies to."
      formId={FORM_ID}
      submitLabel={groupId ? "Save changes" : "Add group"}
      isSubmitting={form.formState.isSubmitting}
      error={error}
    >
              <Form {...form}>
          <form
            id={FORM_ID}
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4 sm:gap-5"
          >
            <DashboardCard title="Group">
            <div className="flex flex-col gap-5">
            <FormField
              name="name"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Group name</FormLabel>
                  <FormControl>
                    <Input {...field}  />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="teamId"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Team</FormLabel>
                  <FormControl>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={field.disabled}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a team" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams.map((t: { id: string; name: string }) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="description"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      className="h-20 resize-none"
                      {...field}
                      value={field.value ?? ""}
                      placeholder="Optional"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            </div>
            </DashboardCard>

            <DashboardCard title="Eligibility">
            <div className="flex flex-col gap-5">

              <FormField
                name="rules.onlyConfirmed"
                control={form.control}
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between">
                    <FormLabel>Only confirmed employees</FormLabel>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  name="rules.minMonths"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Minimum months employed</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          {...field}
                          value={field.value ?? ""}
                          placeholder="e.g. 6"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  name="rules.minAge"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Minimum age</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          {...field}
                          value={field.value ?? ""}
                          placeholder="e.g. 21"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  name="rules.departments"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Departments (separate with commas)</FormLabel>
                      <FormControl>
                        <SavedListInput value={field.value ?? []} onSave={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  name="rules.employmentTypes"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Employment types (separate with commas)</FormLabel>
                      <FormControl>
                        <SavedListInput value={field.value ?? []} onSave={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
            </DashboardCard>
          </form>
        </Form>
    </FormPage>
  );
}
