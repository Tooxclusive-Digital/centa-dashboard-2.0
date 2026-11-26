"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { DateInput } from "@/shared/ui/date-input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { FormActions } from "@/shared/ui/form-actions";
import FormError from "@/shared/ui/form-error";
import { LoadError } from "@/shared/ui/load-error";
import NotFoundSection from "@/shared/ui/not-found-section";
import PageHeader from "@/shared/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";

import type { OffboardingConfig } from "@/types/offboarding/offboarding.type";

import { ChecklistPicker } from "../_components/ChecklistPicker";
import { useOffboardingConfig } from "../_components/OffboardingDetailView";
import { daysUntil } from "../_components/offboarding-dates";

const schema = z.object({
  terminationType: z.string().min(1, "Choose a type"),
  terminationReason: z.string().min(1, "Choose a reason"),
  terminationDate: z.string().min(1, "Choose their last day"),
  eligibleForRehire: z.boolean(),
  checklistItemIds: z.array(z.string()),
  notes: z.string(),
  confirm: z.boolean().refine((v) => v, "Confirm to start the offboarding"),
});
type Values = z.infer<typeof schema>;

/** Starts someone's offboarding in one step, then opens its page. */
export default function BeginOffboarding() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const employeeId = searchParams.get("employeeId");
  const employeeName = searchParams.get("employeeName")?.trim() || "this employee";
  const axios = useAxiosAuth();
  const { data: session } = useSession();

  const { data: config, isPending, refetch } = useOffboardingConfig();

  // Already being offboarded: go to that one instead of failing on submit.
  const { data: current } = useQuery<{ id: string } | null>({
    queryKey: ["offboarding-current", employeeId],
    queryFn: async () =>
      (await axios.get(`/api/offboarding/employee/${employeeId}/current`)).data
        .data,
    enabled: Boolean(session?.backendTokens?.accessToken && employeeId),
  });
  useEffect(() => {
    if (current?.id)
      router.replace(`/dashboard/employees/offboarding/${current.id}`);
  }, [current, router]);

  if (!employeeId) {
    return (
      <NotFoundSection
        title="Who is leaving?"
        description="Start an offboarding from the person’s profile."
        buttonHref="/dashboard/employees"
        buttonText="Go to employees"
      />
    );
  }

  return (
    <>
      <BackButton
        href={`/dashboard/employees/${employeeId}`}
        label="Back to profile"
        className="mb-0"
      />
      <PageHeader
        title={`Offboard ${employeeName}`}
        description="They keep their access until their last day. The day after, their status changes and their sign-in stops working."
      />

      {isPending ? (
        <Skeleton className="h-[480px] max-w-3xl rounded-[20px]" />
      ) : !config ? (
        <LoadError
          message="Offboarding settings didn’t load."
          onRetry={() => refetch()}
        />
      ) : (
        <BeginForm
          config={config}
          employeeId={employeeId}
          employeeName={employeeName}
        />
      )}
    </>
  );
}

function BeginForm({
  config,
  employeeId,
  employeeName,
}: {
  config: OffboardingConfig;
  employeeId: string;
  employeeName: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      terminationType: "",
      terminationReason: "",
      terminationDate: "",
      eligibleForRehire: true,
      // Every checklist item to start with.
      checklistItemIds: config.checklist.map((c) => c.id),
      notes: "",
      confirm: false,
    },
  });

  const start = useCreateMutation<
    Omit<Values, "confirm"> & { employeeId: string }
  >({
    endpoint: "/api/offboarding/begin",
    successMessage: "Offboarding started",
    refetchKey: "offboarding-sessions",
  });

  const onSubmit = async (values: Values) => {
    setError("");
    const payload = {
      employeeId,
      terminationType: values.terminationType,
      terminationReason: values.terminationReason,
      terminationDate: values.terminationDate,
      eligibleForRehire: values.eligibleForRehire,
      checklistItemIds: values.checklistItemIds,
      notes: values.notes,
    };
    const created = (await start(payload, setError)) as
      { data?: { id: string } } | undefined;
    if (created?.data?.id)
      router.push(`/dashboard/employees/offboarding/${created.data.id}`);
  };

  const lastDay = useWatch({ control: form.control, name: "terminationDate" });
  const past = lastDay ? daysUntil(lastDay) < 0 : false;

  return (
    <>
      <Form {...form}>
        <form
          id="offboarding-begin-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex max-w-3xl flex-col gap-5"
        >
          <DashboardCard title="Leaving">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                name="terminationType"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Type</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {config.types.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="terminationReason"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Reason</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a reason" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {config.reasons.map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="terminationDate"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Last day</FormLabel>
                    <FormControl>
                      <DateInput
                        value={field.value}
                        onChange={field.onChange}
                      />
                    </FormControl>
                    {past ? (
                      <p className="text-[13px] text-warning-ink">
                        That’s in the past, so they leave as soon as you start
                        this.
                      </p>
                    ) : null}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="eligibleForRehire"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Would rehire</FormLabel>
                    <Select
                      value={field.value ? "yes" : "no"}
                      onValueChange={(v) => field.onChange(v === "yes")}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="yes">Yes</SelectItem>
                        <SelectItem value="no">No</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>
          </DashboardCard>

          <DashboardCard
            title="Tasks"
            description="Each becomes a task with an owner and a due date. You can add or remove tasks later."
          >
            <FormField
              name="checklistItemIds"
              control={form.control}
              render={({ field }) => (
                <ChecklistPicker
                  items={config.checklist}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </DashboardCard>

          <DashboardCard title="Notes">
            <FormField
              name="notes"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Textarea
                      {...field}
                      rows={4}
                      aria-label="Notes"
                      placeholder="Anything HR should know (optional)"
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </DashboardCard>

          <FormField
            name="confirm"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <label className="flex cursor-pointer items-start gap-3 text-[15px] font-medium text-ink">
                  <Checkbox
                    className="mt-0.5"
                    checked={field.value === true}
                    onCheckedChange={(checked) =>
                      field.onChange(checked === true)
                    }
                  />
                  I confirm {employeeName} is leaving on this date.
                </label>
                <FormMessage />
              </FormItem>
            )}
          />
          {error ? <FormError message={error} /> : null}
        </form>
      </Form>

      <FormActions>
        <Button
          type="submit"
          form="offboarding-begin-form"
          isLoading={form.formState.isSubmitting}
          disabled={!config}
        >
          Start offboarding
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </FormActions>
    </>
  );
}
