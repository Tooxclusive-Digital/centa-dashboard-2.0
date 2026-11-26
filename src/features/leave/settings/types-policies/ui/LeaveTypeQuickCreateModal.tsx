"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Input } from "@/shared/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import FormError from "@/shared/ui/form-error";
import { HexColorPicker } from "react-colorful";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  isPaid: z.boolean(),
  colorTag: z.string().optional(),
});

type LeaveTypeForm = z.infer<typeof schema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

const LeaveTypeQuickCreateModal = ({ isOpen, onClose, onCreated }: Props) => {
  const [error, setError] = useState("");

  const form = useForm<LeaveTypeForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      isPaid: true,
      colorTag: "#007bff",
    },
  });

  const createLeaveType = useCreateMutation({
    endpoint: "/api/leave-types",
    successMessage: "Leave type added",
    refetchKey: "leave-types",
    onSuccess: () => {
      form.reset();
      onCreated?.();
      onClose();
    },
    onError: setError,
  });

  const onSubmit = async (data: LeaveTypeForm) => {
    await createLeaveType(data, setError);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add leave type</DialogTitle>
        </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 my-6">
              <FormField
                name="name"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g. Compassionate Leave" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="isPaid"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Is Paid?</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={(value) => field.onChange(value === "true")}
                        defaultValue={String(field.value)}
                        className="flex space-x-4"
                      >
                        <FormItem>
                          <FormControl>
                            <RadioGroupItem value="true" />
                          </FormControl>
                          <FormLabel>Yes</FormLabel>
                        </FormItem>
                        <FormItem>
                          <FormControl>
                            <RadioGroupItem value="false" />
                          </FormControl>
                          <FormLabel>No</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="colorTag"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Color tag</FormLabel>
                    <div className="flex items-center space-x-4">
                      <div className="w-62.5">
                        <HexColorPicker
                          color={field.value}
                          onChange={field.onChange}
                          className="rounded-xl border border-line-soft"
                        />
                      </div>
                      <div className="w-22.5">
                        <Input
                          {...field}
                          value={field.value}
                          onChange={field.onChange}
                        />
                      </div>
                      <div
                        className="w-8 h-8 rounded-full border shadow-xs"
                        style={{ backgroundColor: field.value }}
                      />
                    </div>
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
            Add
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default LeaveTypeQuickCreateModal;
