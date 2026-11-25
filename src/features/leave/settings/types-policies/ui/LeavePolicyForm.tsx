"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import type { LeavePolicy } from "@/features/leave/types/leave.type";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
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
import { Switch } from "@/shared/ui/switch";

import { useLeaveTypes } from "../hooks/use-leave-types";
import LeaveTypeQuickCreateModal from "./LeaveTypeQuickCreateModal";

const policySchema = z.object({
  leaveTypeId: z.string().min(1, "Choose a leave type"),
  accrualEnabled: z.boolean(),
  accrualFrequency: z.string().optional(),
  accrualAmount: z.string().optional(),
  allowCarryover: z.boolean(),
  maxBalance: z.string().optional(),
  genderEligibility: z.string().optional(),
  isSplittable: z.boolean(),
});

type PolicyValues = z.infer<typeof policySchema>;

const LIST = "/dashboard/leave/settings/types-policies";
const FORM_ID = "leave-policy-form";

export function LeavePolicyForm({ policy }: { policy?: LeavePolicy }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [addingType, setAddingType] = useState(false);
  const { data: leaveTypes } = useLeaveTypes();

  const form = useForm<PolicyValues>({
    resolver: zodResolver(policySchema),
    defaultValues: {
      leaveTypeId: policy?.leaveTypeId ?? "",
      accrualEnabled: policy?.accrualEnabled ?? false,
      accrualFrequency: policy?.accrualFrequency ?? "monthly",
      accrualAmount: policy?.accrualAmount ?? "",
      allowCarryover: policy?.allowCarryover ?? false,
      maxBalance: policy?.maxBalance != null ? String(policy.maxBalance) : "",
      genderEligibility: policy?.genderEligibility ?? "any",
      isSplittable: policy?.isSplittable ?? true,
    },
  });

  const accrues = form.watch("accrualEnabled");
  const leaveTypeId = form.watch("leaveTypeId");
  const done = () => router.push(LIST);

  const create = useCreateMutation({
    endpoint: `/api/leave-policy/${leaveTypeId}`,
    successMessage: "Leave policy added",
    refetchKey: "leave-policies",
    onSuccess: done,
    onError: setError,
  });

  const update = useUpdateMutation({
    endpoint: `/api/leave-policy/${policy?.id}`,
    successMessage: "Leave policy updated",
    refetchKey: "leave-policies",
    onSuccess: done,
    onError: setError,
  });

  const onSubmit = async ({ leaveTypeId: _leaveTypeId, ...values }: PolicyValues) => {
    const payload = {
      ...values,
      accrualFrequency: values.accrualEnabled ? values.accrualFrequency : undefined,
      accrualAmount: values.accrualEnabled ? values.accrualAmount : undefined,
      maxBalance: values.maxBalance ? Number(values.maxBalance) : 0,
    };
    if (policy) await update(payload, setError);
    else await create(payload, setError);
  };

  const toggles = [
    { name: "accrualEnabled", label: "Build up over time", hint: "Staff earn this leave gradually." },
    { name: "allowCarryover", label: "Allow carryover", hint: "Unused days roll into next year." },
    { name: "isSplittable", label: "Can be split", hint: "It can be taken in separate blocks." },
  ] as const;

  return (
    <FormPage
      backHref={LIST}
      backLabel="Back to types and policies"
      title={policy ? "Edit leave policy" : "New leave policy"}
      description="How a leave type is earned and who can take it."
      formId={FORM_ID}
      submitLabel={policy ? "Save changes" : "Add policy"}
      isSubmitting={form.formState.isSubmitting}
      error={error}
    >
      <Form {...form}>
        <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4 sm:gap-5">
          <DashboardCard title="Leave type">
            <FormField
              name="leaveTypeId"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between gap-3">
                    <FormLabel required>Type</FormLabel>
                    {policy ? null : (
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-[13px]"
                        onClick={() => setAddingType(true)}
                      >
                        New type
                      </Button>
                    )}
                  </div>
                  <Select onValueChange={field.onChange} value={field.value} disabled={Boolean(policy)}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a leave type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(leaveTypes ?? []).map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </DashboardCard>

          <DashboardCard title="Rules">
            <div>
              {toggles.map((toggle) => (
                <FormField
                  key={toggle.name}
                  name={toggle.name}
                  control={form.control}
                  render={({ field }) => (
                    <SettingRow label={toggle.label} hint={toggle.hint} htmlFor={toggle.name}>
                      <Switch id={toggle.name} checked={field.value} onCheckedChange={field.onChange} />
                    </SettingRow>
                  )}
                />
              ))}
            </div>
            {accrues ? (
              <div className="grid grid-cols-1 gap-4 border-t border-line-faint pt-5 sm:grid-cols-2">
                <FormField
                  name="accrualFrequency"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Frequency</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="quarterly">Quarterly</SelectItem>
                          <SelectItem value="annually">Annually</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  name="accrualAmount"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Days earned each time</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value ?? ""} placeholder="e.g. 2.00" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            ) : null}
          </DashboardCard>

          <DashboardCard title="Limits">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                name="maxBalance"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Maximum balance (days)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} {...field} value={field.value ?? ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="genderEligibility"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Who can take it</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Everyone</SelectItem>
                        <SelectItem value="female">Women only</SelectItem>
                        <SelectItem value="male">Men only</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </DashboardCard>
        </form>
      </Form>

      <LeaveTypeQuickCreateModal isOpen={addingType} onClose={() => setAddingType(false)} />
    </FormPage>
  );
}
