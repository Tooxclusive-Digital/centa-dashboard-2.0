"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format, parse } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Checkbox } from "@/shared/ui/checkbox";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { DateInput } from "@/shared/ui/date-input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { FormPage } from "@/shared/ui/form-page";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Textarea } from "@/shared/ui/textarea";
import type { BenefitPlan } from "@/types/benefits.type";

import { coverageOptions } from "../config/benefit-modal.constants";
import { benefitTypes } from "../config/benefit.constants";
import { useBenefitGroups } from "../hooks/use-benefit-groups";
import { benefitSchema } from "../schema/benefit.schema";

const planSchema = benefitSchema.extend({
  category: z.string().min(1, "Choose a category"),
});
type PlanValues = z.infer<typeof planSchema>;

const LIST = "/dashboard/benefits";
const FORM_ID = "benefit-plan-form";

const toDateInput = (value?: Date) => (value ? format(value, "yyyy-MM-dd") : "");
const fromDateInput = (value: string) => parse(value, "yyyy-MM-dd", new Date());

export function BenefitPlanForm({ plan }: { plan?: BenefitPlan }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const { groups } = useBenefitGroups();

  const form = useForm<PlanValues>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      category: plan?.category ?? "",
      name: plan?.name ?? "",
      benefitGroupId: plan?.benefitGroupId ?? "",
      description: plan?.description ?? "",
      coverageOptions: plan?.coverageOptions ?? [],
      cost: Object.fromEntries(
        Object.entries(plan?.cost ?? {}).map(([tier, amount]) => [tier, String(amount)]),
      ),
      startDate: plan?.startDate ? new Date(plan.startDate) : new Date(),
      endDate: plan?.endDate ? new Date(plan.endDate) : undefined,
      split: (plan?.split as PlanValues["split"]) ?? "employee",
      employerContribution: Number(plan?.employerContribution ?? 0),
    },
  });

  const selectedTiers = form.watch("coverageOptions") ?? [];
  const split = form.watch("split");
  const done = () => router.push(LIST);

  const create = useCreateMutation({
    endpoint: "/api/benefit-plan",
    successMessage: "Benefit added",
    refetchKey: "benefits",
    onSuccess: done,
    onError: setError,
  });

  const update = useUpdateMutation({
    endpoint: `/api/benefit-plan/${plan?.id}`,
    successMessage: "Benefit updated",
    refetchKey: "benefits",
    onSuccess: done,
    onError: setError,
  });

  const onSubmit = async (values: PlanValues) => {
    setError("");
    if (values.coverageOptions.some((tier) => !values.cost?.[tier]?.trim())) {
      form.setError("cost", { message: "Enter a monthly cost for each coverage level." });
      return;
    }
    // Only the ticked levels: unticking one must not leave its old price behind.
    const payload = {
      ...values,
      cost: Object.fromEntries(values.coverageOptions.map((tier) => [tier, values.cost?.[tier] ?? ""])),
    };
    if (plan) await update(payload, setError);
    else await create(payload, setError);
  };

  return (
    <FormPage
      backHref={LIST}
      backLabel="Back to benefits"
      title={plan ? "Edit benefit plan" : "New benefit plan"}
      formId={FORM_ID}
      submitLabel={plan ? "Save changes" : "Add plan"}
      isSubmitting={form.formState.isSubmitting}
      error={error}
    >
      <Form {...form}>
        <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4 sm:gap-5">
          <DashboardCard title="Plan">
            <div className="flex flex-col gap-5">
              <FormField
                name="name"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  name="category"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Category</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                        <SelectContent>
                          {benefitTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name="benefitGroupId"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Benefit group</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a group" />
                        </SelectTrigger>
                        <SelectContent>
                          {groups.map((group: { id: string; name: string }) => (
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
                <FormField
                  name="startDate"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel required>Start date</FormLabel>
                      <DateInput
                        value={toDateInput(field.value)}
                        onChange={(value) => field.onChange(fromDateInput(value))}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name="endDate"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End date (optional)</FormLabel>
                      <DateInput
                        value={toDateInput(field.value)}
                        onChange={(value) => field.onChange(fromDateInput(value))}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                name="description"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} value={field.value ?? ""} className="h-24 resize-none" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </DashboardCard>

          <DashboardCard title="Coverage" description="Who this plan can cover, and who pays for it.">
            <div className="flex flex-col gap-5">
              <FormField
                name="coverageOptions"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Coverage levels</FormLabel>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {coverageOptions.map((option) => (
                        <label key={option} className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
                          <Checkbox
                            checked={field.value?.includes(option)}
                            onCheckedChange={(checked) =>
                              field.onChange(
                                checked
                                  ? [...(field.value ?? []), option]
                                  : (field.value ?? []).filter((value: string) => value !== option),
                              )
                            }
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  name="split"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Who pays</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="employee">Employee</SelectItem>
                          <SelectItem value="employer">Employer</SelectItem>
                          <SelectItem value="shared">Shared</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {split === "shared" ? (
                  <FormField
                    name="employerContribution"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Employer contribution (%)</FormLabel>
                        <FormControl>
                          <Input type="number" min={0} max={100} step={1} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : null}
              </div>
            </div>
          </DashboardCard>

          <DashboardCard title="Monthly cost" description="What each coverage level costs per month, in naira.">
            {selectedTiers.length ? (
              <FormField
                name="cost"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <div>
                      {selectedTiers.map((tier: string) => (
                        <SettingRow key={tier} label={tier}>
                          <Input
                            aria-label={`${tier} monthly cost`}
                            inputMode="decimal"
                            className="w-40 shrink-0"
                            value={field.value?.[tier] ?? ""}
                            onChange={(e) => field.onChange({ ...field.value, [tier]: e.target.value })}
                          />
                        </SettingRow>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <p className="text-sm text-ink-3">Choose a coverage level above to set its cost.</p>
            )}
          </DashboardCard>
        </form>
      </Form>
    </FormPage>
  );
}
