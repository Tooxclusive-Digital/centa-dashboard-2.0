"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import React, { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Form, FormField, FormItem, FormMessage } from "@/shared/ui/form";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";

const competencySchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Max 100 characters"),
  description: z.string().max(255, "Max 255 characters").optional(),
});

type CompetencyInput = z.infer<typeof competencySchema>;

interface CompetencyModalProps {
  open: boolean;
  setOpen: (value: boolean) => void;
  initialData?: CompetencyInput & { id: string }; // optional for edit
}

export default function CompetencyModal({
  open,
  setOpen,
  initialData,
}: CompetencyModalProps) {
  const form = useForm<CompetencyInput>({
    resolver: zodResolver(competencySchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  // Populate form for edit
  useEffect(() => {
    if (initialData) {
      form.reset({
        name: initialData.name,
        description: initialData.description || "",
      });
    }
  }, [initialData, form]);

  const create = useCreateMutation({
    endpoint: "/api/performance-seed/competency",
    successMessage: "Competency created",
    refetchKey: "competencies",
  });

  const update = useUpdateMutation({
    endpoint: `/api/performance-seed/competency/${initialData?.id}`,
    successMessage: "Competency updated",
    refetchKey: "competencies",
  });

  const onSubmit = async (data: CompetencyInput) => {
    if (initialData) {
      await update(data);
    } else {
      await create(data);
    }
    setOpen(false);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={(open) => !open && setOpen(false)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initialData ? "Edit Competency" : "Create Competency"}</DialogTitle>
        </DialogHeader>
          <Form {...form}>
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <Label>Name</Label>
                    <Input {...field} />
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <Label>Description</Label>
                    <Input {...field} />
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </Form>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={form.handleSubmit(onSubmit)} isLoading={form.formState.isSubmitting} disabled={!form.formState.isValid}>
            {initialData ? "Update" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
