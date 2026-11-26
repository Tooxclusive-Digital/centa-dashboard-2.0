"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Button } from "@/shared/ui/button";
import { DateInput } from "@/shared/ui/date-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/shared/ui/form";
import FormError from "@/shared/ui/form-error";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import type {
  OffboardingConfig,
  OffboardingDetail,
} from "@/types/offboarding/offboarding.type";

const schema = z.object({
  terminationType: z.string().min(1, "Choose a type"),
  terminationReason: z.string().min(1, "Choose a reason"),
  terminationDate: z.string().min(1, "Choose their last day"),
  eligibleForRehire: z.boolean(),
  notes: z.string(),
});
type Values = z.infer<typeof schema>;

/** Type, reason, last day, rehire and notes for one offboarding. */
export function EditOffboardingDialog({
  offboarding,
  config,
  open,
  onOpenChange,
}: {
  offboarding: OffboardingDetail;
  config: OffboardingConfig | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    values: {
      terminationType: offboarding.terminationTypeId ?? "",
      terminationReason: offboarding.terminationReasonId ?? "",
      terminationDate: offboarding.terminationDate,
      eligibleForRehire: offboarding.eligibleForRehire,
      notes: offboarding.notes ?? "",
    },
  });

  const save = useUpdateMutation({
    endpoint: `/api/offboarding/${offboarding.id}`,
    successMessage: "Offboarding updated",
    refetchKey: "offboarding offboarding-sessions",
  });

  const onSubmit = async (values: Values) => {
    setError(null);
    await save(values, (message) => setError(message), () => onOpenChange(false));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit offboarding</DialogTitle>
          <DialogDescription>
            {offboarding.leftAt
              ? "They have already left. A new last day also changes their end date."
              : "They leave the day after their last day."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            id="edit-offboarding"
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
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
                        {config?.types.map((t) => (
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
                        {config?.reasons.map((r) => (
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
                      <DateInput value={field.value} onChange={field.onChange} />
                    </FormControl>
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
            <FormField
              name="notes"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={4} placeholder="Anything HR should know" />
                  </FormControl>
                </FormItem>
              )}
            />
            {error ? <FormError message={error} /> : null}
          </form>
        </Form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-offboarding"
            isLoading={form.formState.isSubmitting}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
