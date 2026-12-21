"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/shared/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import FormError from "@/shared/ui/form-error";
import { Switch } from "@/shared/ui/switch";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { DUE_OPTIONS } from "@/app/dashboard/employees/offboarding/_components/offboarding-dates";

type ConfigType = "types" | "reasons" | "checklist";

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: ConfigType;
  isEditing?: boolean;
  data?: {
    id: string;
    name: string;
    description?: string;
    isAssetReturnStep?: boolean;
    assignee?: "hr" | "manager";
    dueOffsetDays?: number | null;
  };
}

const schemas = {
  types: z.object({
    name: z.string().min(1, "Name is required"),
    description: z.string().optional(),
  }),
  reasons: z.object({
    name: z.string().min(1, "Name is required"),
    description: z.string().optional(),
  }),
  checklist: z.object({
    name: z.string().min(1, "Name is required"),
    description: z.string().optional(),
    isAssetReturnStep: z.boolean().optional(),
    assignee: z.enum(["hr", "manager"]).optional(),
    /** "last" for the last day, else days from it. */
    due: z.string().optional(),
  }),
};

const dueValue = (offset: number | null | undefined) =>
  offset === null || offset === undefined ? "last" : String(offset);

export default function OffboardingConfigModal({
  isOpen,
  onClose,
  activeTab,
  isEditing = false,
  data,
}: ConfigModalProps) {
  const [error, setError] = useState<string | null>(null);

  const form = useForm<z.infer<(typeof schemas)[typeof activeTab]>>({
    resolver: zodResolver(schemas[activeTab]),
    defaultValues: {
      name: "",
      description: "",
      ...(activeTab === "checklist"
        ? { isAssetReturnStep: false, assignee: "hr" as const, due: "last" }
        : {}),
    },
  });

  useEffect(() => {
    if (isEditing && data) {
      form.reset(data);
    }
  }, [isEditing, data, form]);

  const endpointMap = {
    types: "/api/offboarding-config/type",
    reasons: "/api/offboarding-config/reason",
    checklist: "/api/offboarding-config/checklist",
  };

  const updateEndpoint = `${endpointMap[activeTab]}/${data?.id ?? ""}`;

  const createMutation = useCreateMutation({
    endpoint: endpointMap[activeTab],
    successMessage: "Created successfully",
    refetchKey: `offboarding-config`,
  });

  const updateMutation = useUpdateMutation({
    endpoint: updateEndpoint,
    successMessage: "Updated successfully",
    refetchKey: `offboarding-config`,
    onSuccess: () => {
      onClose();
    },
  });

  useEffect(() => {
    if (isEditing && data) {
      form.reset({
        name: data.name,
        description: data.description,
        isAssetReturnStep: data.isAssetReturnStep ?? false,
        assignee: data.assignee ?? "hr",
        due: dueValue(data.dueOffsetDays),
      });
    } else {
      // Reset form to blank when adding
      form.reset({
        name: "",
        description: "",
        isAssetReturnStep: false,
        assignee: "hr",
        due: "last",
      });
    }
  }, [isEditing, data, form]);
  const onSubmit = async (input: z.infer<(typeof schemas)[typeof activeTab]>) => {
    // Checklist items send their due date as days from the last day.
    const { due, ...rest } = input as { due?: string } & Record<string, unknown>;
    const values =
      activeTab === "checklist"
        ? { ...rest, dueOffsetDays: !due || due === "last" ? null : Number(due) }
        : rest;
    if (isEditing && data?.id) {
      await updateMutation(values, setError, onClose);
    } else {
      await createMutation(values, setError, form.reset, onClose);
    }
  };

  const titleMap = {
    types: "Termination Type",
    reasons: "Termination Reason",
    checklist: "Checklist Item",
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{`${isEditing ? "Edit" : "Add"} ${titleMap[activeTab]}`}</DialogTitle>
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
                      <Input {...field} placeholder="e.g. Laid Off" />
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
                      <Input {...field} placeholder="Optional description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {activeTab === "checklist" && (
                <FormField
                  name="isAssetReturnStep"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel>Asset Return Step</FormLabel>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              )}
              {activeTab === "checklist" && (
                <FormField
                  name="assignee"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel>The line manager does this</FormLabel>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value === "manager"}
                          onCheckedChange={(on) => field.onChange(on ? "manager" : "hr")}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              )}
              {activeTab === "checklist" && (
                <FormField
                  name="due"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>When it’s due</FormLabel>
                      <Select value={field.value ?? "last"} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {DUE_OPTIONS.map((o) => (
                            <SelectItem key={o.label} value={dueValue(o.value)}>
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
              )}
            </form>
          </Form>

          {error && <FormError message={error} />}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={form.handleSubmit(onSubmit)} isLoading={form.formState.isSubmitting}>
            {isEditing ? "Update" : "Add"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
