"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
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
import { useQueryClient } from "@tanstack/react-query";
import { loanSchema } from "@/schema/loan.schema";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { EmployeeSingleSelect } from "@/shared/ui/employee-single-select";

interface LoanModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LoanModal = ({ isOpen, onClose }: LoanModalProps) => {
  const [error, setError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const form = useForm<z.infer<typeof loanSchema>>({
    resolver: zodResolver(loanSchema),
  });

  const refreshHistory = () => {
    queryClient.invalidateQueries({ queryKey: ["loanHistory"] });
  };

  const requestLoan = useCreateMutation({
    endpoint: `/api/salary-advance/request/${form.getValues("employee_id")}`,
    successMessage: "Loan requested successfully",
    refetchKey: "loans",
  });

  async function onSubmit(values: z.infer<typeof loanSchema>) {
    setError(null);
    if (
      values.preferredMonthlyPayment !== undefined &&
      Number(values.preferredMonthlyPayment) >
        values.amount / values.tenureMonths
    ) {
      setError(
        "Your preferred monthly payment is higher than the calculated monthly payment",
      );
      return;
    }

    // check if preferredMonthlyPayment total is equal to amount
    if (
      values.preferredMonthlyPayment !== undefined &&
      Number(values.preferredMonthlyPayment) * values.tenureMonths !==
        values.amount
    ) {
      setError("Preferred Monthly Payment * Tenure should be equal to Amount");
      return;
    }

    await requestLoan(values, setError, form.reset, onClose);
    refreshHistory();
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add salary advance</DialogTitle>
          <DialogDescription>Assign a new salary advance to an employee.</DialogDescription>
        </DialogHeader>
          <section>

            {/* Loan Form */}
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-3 my-6"
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input type="text" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="tenureMonths"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Length (Months)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} placeholder="e.g. 12" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="preferredMonthlyPayment"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Preferred monthly payment</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Assign Loan to Employee */}
                <EmployeeSingleSelect
                  name="employee_id"
                  label="Assign to"
                  placeholder="Search employees..."
                />

                {/* Form Error */}
                {error && <FormError message={error} />}
              </form>
            </Form>
          </section>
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

export default LoanModal;
