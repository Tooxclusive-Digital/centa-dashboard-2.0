"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import FormError from "@/shared/ui/form-error";
import { Loan } from "@/types/loans.type";
import { editLoanSchema } from "@/schema/loan.schema";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";

interface EditLoanModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingLoan?: Loan | null;
  isEditing: boolean;
}

const EditLoanModal = ({
  isOpen,
  onClose,
  editingLoan,
  isEditing,
}: EditLoanModalProps) => {
  const [error, setError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof editLoanSchema>>({
    resolver: zodResolver(editLoanSchema),
  });

  const { setValue, reset } = form;

  useEffect(() => {
    if (!isEditing) return;
    if (!editingLoan) return;
    form.setValue("status", editingLoan.status);
  }, [isEditing, editingLoan, setValue, reset, form]);

  const updateLoanRequest = useUpdateMutation({
    endpoint: `/api/salary-advance/update-status/${editingLoan?.loanId}`,
    successMessage: "Loan request updated successfully",
    refetchKey: "loans",
    method: "PATCH",
  });

  async function onSubmit(values: z.infer<typeof editLoanSchema>) {
    setError(null);
    // Update loan status
    if (!editingLoan || !editingLoan.loanId) {
      setError("Loan ID is missing");
      return;
    }
    await updateLoanRequest(values, setError, onClose);
    form.reset();
  }
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Review loan request</DialogTitle>
          <DialogDescription>Review and approve or reject the loan request.</DialogDescription>
        </DialogHeader>
          <section>

            {/* Loan Form */}
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-5 my-6"
              >
                {/* Assign Loan to Employee */}
                <FormField
                  name="status"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Review salary advance</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder="Review"
                            defaultValue={field.value}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="approved">Approved</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="reason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reason if rejected</FormLabel>
                      <FormControl>
                        <Input type="text" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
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
            Add Loan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditLoanModal;
