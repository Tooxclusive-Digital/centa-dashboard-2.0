"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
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
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useState } from "react";
import FormError from "@/shared/ui/form-error";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";

interface CostCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEditing?: boolean;
  selected?: {
    id: string;
    name: string;
    code: string;
    budget: number;
  } | null;
}

const CostCenterSchema = z.object({
  budget: z.coerce.number().default(50),
  name: z.string({
    message: "Please enter a name",
  }),
  code: z.string({
    message: "code enter a name",
  }),
});

export const CostCenterModal = ({
  isOpen,
  onClose,
  isEditing,
  selected,
}: CostCenterModalProps) => {
  const [error, setError] = useState("");

  const createBonus = useCreateMutation<{
    code: string;
    name: string;
    budget: number;
  }>({
    endpoint: "/api/cost-centers",
    successMessage: "'cost centers added successfully!",
    refetchKey: "cost-centers company-elements onboarding payroll",
  });

  const updateCostCenter = useUpdateMutation({
    endpoint: `/api/cost-centers/${selected?.id}`,
    successMessage: "Cost center updated successfully",
    refetchKey: "cost-centers company-elements onboarding payroll",
  });

  const form = useForm<z.infer<typeof CostCenterSchema>>({
    resolver: zodResolver(CostCenterSchema),
    defaultValues: {
      name: selected?.name || "",
      code: selected?.code || "",
      budget: selected?.budget || 50,
    },
  });

  const onSubmit = async (values: z.infer<typeof CostCenterSchema>) => {
    if (isEditing) {
      await updateCostCenter(values, setError, onClose);
    } else {
      await createBonus(values, setError, form.reset, onClose);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Cost center</DialogTitle>
          <DialogDescription>Add or change a cost center.</DialogDescription>
        </DialogHeader>
          <section>

            {/* Add New Deduction Form */}
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6 my-6"
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Code</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="budget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Budget</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
              {error ? <FormError message={error} /> : ""}
            </Form>
          </section>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={form.handleSubmit(onSubmit)} isLoading={form.formState.isSubmitting}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
