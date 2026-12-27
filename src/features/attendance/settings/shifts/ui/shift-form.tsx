"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { FormPage } from "@/shared/ui/form-page";
import { MultiSelect } from "@/shared/ui/multi-select";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormControl,
  FormDescription,
} from "@/shared/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import type { Shift } from "@/types/shift.type";
import { endsNextDay, shiftDays, type ShiftFormValues } from "../schema/shift.schema";
import { useOfficeLocationsQuery } from "../hooks/use-office-locations-query";
import { useShiftMutation } from "../hooks/use-shift-mutation";
import { useShiftForm } from "../hooks/use-shift-form";

const LIST = "/dashboard/time/settings/shifts";

export function ShiftFormPage({
  isEditing = false,
  initialData,
  id,
}: {
  isEditing?: boolean;
  initialData?: Shift;
  id?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");

  const { form, selectedWorkingDays, setSelectedWorkingDays } =
    useShiftForm(initialData);

  const { data: locations, isLoading } = useOfficeLocationsQuery();

  const { createShift, updateShift } = useShiftMutation({
    id,
    onClose: () => router.push(LIST),
    onError: setError,
  });

  const startTime = form.watch("startTime");

  const onSubmit = async (values: ShiftFormValues) => {
    const payload = { ...values, workingDays: selectedWorkingDays };

    if (isEditing) {
      await updateShift(payload, setError, form.reset);
      return;
    }

    await createShift(payload, setError, form.reset);
  };

  return (
    <FormPage
      backHref={LIST}
      backLabel="Back to shifts"
      title={isEditing ? "Edit shift" : "New shift"}
      formId="shift-form"
      submitLabel={isEditing ? "Save changes" : "Add shift"}
      isSubmitting={form.formState.isSubmitting}
      error={error}
    >
      <Form {...form}>
        <form
          id="shift-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4 sm:gap-5"
        >
          <DashboardCard title="Shift">
          <div className="flex flex-col gap-5">
          <FormField
            name="name"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Shift name</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="e.g. Morning shift" />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            name="locationId"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Office</FormLabel>
                <FormDescription>
                  Optional
                </FormDescription>
                <Select
                  onValueChange={field.onChange}
                  value={field.value || ""}
                  disabled={isLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={isLoading ? "Loading locations…" : "Select a location"} />
                  </SelectTrigger>
                  <SelectContent>
                    {(locations ?? []).map((loc) => (
                      <SelectItem key={loc.id} value={loc.id}>
                        {loc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              name="startTime"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Start time</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              name="endTime"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>End time</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  {endsNextDay(startTime, field.value) ? (
                    <FormDescription>Ends the next day. It counts on the day it starts.</FormDescription>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            name="workingDays"
            control={form.control}
            render={() => (
              <FormItem>
                <FormLabel>Working days</FormLabel>
                <FormControl>
                  <MultiSelect
                    options={shiftDays.map((d) => ({ label: d, value: d }))}
                    selectedOptions={selectedWorkingDays}
                    setSelectedOptions={setSelectedWorkingDays}
                    placeholder="Select working days"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          </div>
          </DashboardCard>

          <DashboardCard title="Clocking rules">
          <div className="flex flex-col gap-5">
          <FormField
            name="lateToleranceMinutes"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Late tolerance (minutes)</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              name="allowEarlyClockIn"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Allow early clock-in</FormLabel>
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(val) => field.onChange(!!val)}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              name="earlyClockInMinutes"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Early clock-in (minutes)</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              name="allowLateClockOut"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Allow late clock-out</FormLabel>
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(val) => field.onChange(!!val)}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              name="lateClockOutMinutes"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Late clock-out (minutes)</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          <FormField
            name="notes"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Notes</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Optional" />
                </FormControl>
              </FormItem>
            )}
          />
          </div>
          </DashboardCard>
        </form>
      </Form>
    </FormPage>
  );
}
