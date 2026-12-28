"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { useState } from "react";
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
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { EmployeeSingleSelect } from "@/shared/ui/employee-single-select";
import { departmentSchema } from "../schema/department.schema";

interface DepartmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEditing?: boolean;
  id?: string;
  name?: string;
  /** Who heads it now. */
  headId?: string;
}

const DepartmentModal = ({
  isOpen,
  onClose,
  id,
  isEditing = false,
  name,
  headId,
}: DepartmentModalProps) => {
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof departmentSchema>>({
    resolver: zodResolver(departmentSchema),
    defaultValues: { name: name ?? "", headId },
  });

  const updateDepartment = useUpdateMutation({
    endpoint: `/api/department/${id}`,
    successMessage: "Department updated successfully",
    refetchKey: "departments onboarding",
  });

  const createDepartment = useCreateMutation({
    endpoint: "/api/department",
    successMessage: "Department created successfully",
    refetchKey: "departments company-elements onboarding",
  });

  const onSubmit = async (values: z.infer<typeof departmentSchema>) => {
    if (isEditing && id) {
      // null takes the head away; leaving it out would keep them.
      const head = values.headId ?? (headId ? null : undefined);
      await updateDepartment({ ...values, headId: head }, setError, onClose);
    } else {
      await createDepartment(values, setError, form.reset, onClose);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Department" : "Add Department"}</DialogTitle>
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
                      <Input {...field} placeholder="IT Department" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <EmployeeSingleSelect
                name="headId"
                label="Head of Department"
                placeholder="Search employee"
              />
            </form>
          </Form>

          {/* Display error message if there is one */}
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
};

export default DepartmentModal;
