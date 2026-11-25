"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import FormError from "@/shared/ui/form-error";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Form,
  FormItem,
  FormLabel,
  FormField,
  FormMessage,
} from "@/shared/ui/form";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/shared/ui/select";

import type { Shift } from "@/types/shift.type";
import {
  shiftModalSchema,
  type ShiftModalSchema,
} from "../schema/shift-modal.schema";
import { useShiftsQuery } from "../hooks/use-shifts-query";
import { useCreateEmployeeShift } from "../hooks/use-create-employee-shift";
import { useUpdateShift } from "../hooks/use-update-shift";
import type { CreateShiftEventPrefill } from "../types/shift-event.type";

export function ShiftModal({
  isOpen,
  onClose,
  isEditing = false,
  initialData,
  id,
}: {
  isOpen: boolean;
  onClose: () => void;
  isEditing?: boolean;
  initialData?: CreateShiftEventPrefill;
  id?: string;
}) {
  const [error, setError] = useState("");

  const form = useForm<ShiftModalSchema>({
    resolver: zodResolver(shiftModalSchema),
    defaultValues: initialData
      ? { shiftId: initialData.shiftId }
      : { shiftId: "" },
  });

  const { data: shifts, isLoading } = useShiftsQuery(isOpen);

  useEffect(() => {
    if (isOpen && initialData) form.reset({ shiftId: initialData.shiftId });
  }, [isOpen, initialData, form]);

  const { updateShift } = useUpdateShift(id);
  const { createEmployeeShift } = useCreateEmployeeShift(
    initialData?.employeeId,
  );

  const filteredShifts = [...(shifts ?? [])].sort((a, b) => {
    const aMatch = a.locationId === initialData?.locationId ? 1 : 0;
    const bMatch = b.locationId === initialData?.locationId ? 1 : 0;
    return bMatch - aMatch;
  });

  const onSubmit = async (values: ShiftModalSchema) => {
    if (!initialData?.date) return;

    if (isEditing && id) {
      await updateShift(
        { shiftId: values.shiftId, shiftDate: initialData.date },
        setError,
        onClose,
      );
      return;
    }

    await createEmployeeShift(
      { shiftId: values.shiftId, shiftDate: initialData.date },
      setError,
      form.reset,
      onClose,
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Change shift" : "Add shift"}</DialogTitle>
        </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 my-6">
              {initialData?.date ? (
                <p className="text-[15px] text-ink-2">
                  For{" "}
                  <span className="font-semibold capitalize text-ink">
                    {initialData.employeeName}
                  </span>{" "}
                  on {format(parseISO(initialData.date), "EEEE d MMMM")}
                </p>
              ) : null}

              <FormField
                name="shiftId"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Shift</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={isLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={isLoading ? "Loading shifts…" : "Select a shift"} />
                      </SelectTrigger>
                      <SelectContent>
                        {filteredShifts.map((shift: Shift) => (
                          <SelectItem key={shift.id} value={shift.id}>
                            {shift.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>

          {error && <FormError message={error} />}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={form.handleSubmit(onSubmit)} isLoading={form.formState.isSubmitting}>
            {isEditing ? "Save change" : "Add shift"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
