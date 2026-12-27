"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
} from "@/shared/ui/form";
import GenericSheet from "@/shared/ui/generic-sheet";
import { FaPlus } from "react-icons/fa";
import { Edit } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import FormError from "@/shared/ui/form-error";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { ExpenseForm, expenseSchema } from "@/schema/expense.schema";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Calendar } from "@/shared/ui/calendar";
import { cn } from "@/lib/utils";
import { FileUploader } from "@/shared/ui/file-uploader";
import { EmployeeSingleSelect } from "@/shared/ui/employee-single-select";

import { handlesEveryonesClaims } from "../lib/claims-access";

const expenseCategories = [
  "Travel",
  "Meals",
  "Supplies",
  "Transport",
  "Accommodation",
  "Entertainment",
  "Other",
];

export function ExpenseModal({
  isEditing = false,
  waiting = false,
  initialData,
  id,
}: {
  isEditing?: boolean;
  /** It hasn't been decided yet. */
  waiting?: boolean;
  initialData?: Partial<ExpenseForm>;
  id?: string;
  employeeName?: string;
}) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState("");
  const [receiptFile, setReceiptFile] = useState<{
    name: string;
    type: string;
    base64: string;
  } | null>(null);

  const form = useForm<ExpenseForm>({
    resolver: zodResolver(expenseSchema),
    defaultValues: initialData || {
      employeeId: "",
      date: "",
      category: "",
      purpose: "",
      amount: "",
      paymentMethod: "",
    },
  });

  const create = useCreateMutation({
    endpoint: "/api/expenses",
    successMessage: "Reimbursement saved",
    refetchKey: "expenses",
    onSuccess: () => setIsOpen(false),
    onError: setError,
  });

  const update = useUpdateMutation({
    endpoint: `/api/expenses/${id}`,
    successMessage: "Reimbursement updated",
    refetchKey: "expenses",
    onSuccess: () => setIsOpen(false),
    onError: setError,
  });

  const onSubmit = async (data: ExpenseForm) => {
    if (isEditing && id) {
      await update({
        ...data,
        employeeId: initialData?.employeeId || data.employeeId,
        // Only a new receipt is sent, so the saved one stays.
        receiptUrl: receiptFile?.base64,
      });
    } else {
      await create(
        {
          ...data,
          receiptUrl: receiptFile?.base64 || "",
        },
        setError,
        form.reset,
      );
    }
  };

  return (
    <GenericSheet
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <span>
          {isEditing ? (
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(true)}>
              <Edit size={20} />
            </Button>
          ) : (
            <Button onClick={() => setIsOpen(true)}>
              <FaPlus className="mr-2" />
              Add new
            </Button>
          )}
        </span>
      }
      title={isEditing ? "Edit reimbursement" : "Add reimbursement"}
      footer={
        <div className="flex justify-end gap-2 mt-6">
          {error && <FormError message={error} />}
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="expense-form">
            {isEditing ? "Update" : "Save"}
          </Button>
        </div>
      }
    >
      <Form {...form}>
        <form
          id="expense-form"
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-6 mt-10"
        >
          {!isEditing && (
            <EmployeeSingleSelect
              name="employeeId"
              label="Assign to"
              placeholder="Search employees..."
              scope={handlesEveryonesClaims(session?.user?.role) ? "all" : "team"}
            />
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => {
                const date = field.value ? new Date(field.value) : null;

                return (
                  <FormItem className="flex flex-col">
                    <FormLabel required>Date</FormLabel>
                    <Popover open={open} onOpenChange={setOpen} modal>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="secondary"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !field.value && "text-ink-3",
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {date
                              ? format(date, "MMM dd, yyyy")
                              : "Select a date"}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={date || undefined}
                          onSelect={(selectedDate) => {
                            if (selectedDate) {
                              field.onChange(
                                selectedDate.toISOString().split("T")[0],
                              ); // Keep it yyyy-mm-dd
                              setOpen(false); // ✅ Close popover on select
                            }
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />
            <FormField
              name="category"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Category</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {expenseCategories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            name="purpose"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel required>Purpose</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Business trip, client lunch..."
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              name="amount"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>Amount</FormLabel>
                  <FormControl>
                    <Input type="text" {...field} />
                  </FormControl>
                  {isEditing && waiting ? (
                    <FormDescription>
                      If you change it, the approvals start again.
                    </FormDescription>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="paymentMethod"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment method</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g. Credit Card, Cash" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FileUploader
            value={receiptFile}
            onChange={setReceiptFile}
            label={isEditing ? "Replace receipt" : "Upload Receipt"}
          />
        </form>
      </Form>
    </GenericSheet>
  );
}
