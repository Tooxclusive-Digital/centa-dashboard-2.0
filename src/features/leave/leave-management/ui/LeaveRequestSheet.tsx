"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import GenericSheet from "@/shared/ui/generic-sheet";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/shared/ui/select";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormControl,
} from "@/shared/ui/form";
import { EmployeeSingleSelect } from "@/shared/ui/employee-single-select";
import FormError from "@/shared/ui/form-error";
import { Textarea } from "@/shared/ui/textarea";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { LeaveRequestForm, leaveRequestSchema } from "../schema/schema";
import { useLeaveTypes } from "../hooks/use-leave-types";
import { useCreateLeaveRequest } from "../hooks/use-create-leave-request";

export const LeaveRequestSheet = () => {
  const [isSheetOpen, setSheetOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<LeaveRequestForm>({
    resolver: zodResolver(leaveRequestSchema),
    defaultValues: {
      employeeId: "",
      leaveTypeId: "",
      startDate: "",
      endDate: "",
      reason: "",
      partialDay: undefined,
    },
  });

  const leaveTypes = useLeaveTypes(isSheetOpen);

  const createLeaveRequest = useCreateLeaveRequest(
    () => {
      form.reset();
      setSheetOpen(false);
      setError(null);
    },
    (m) => setError(m),
  );

  const onSubmit = async (values: LeaveRequestForm) => {
    await createLeaveRequest(values, setError, form.reset);
  };

  const trigger = (
    <Button onClick={() => setSheetOpen(true)}>Request leave</Button>
  );

  return (
    <GenericSheet
      trigger={trigger}
      title="New leave request"
      description="Add a leave request for an employee."
      open={isSheetOpen}
      onOpenChange={setSheetOpen}
      position="right"
    >
      {isSheetOpen && leaveTypes.isPending ? (
        <Skeleton className="mt-6 h-[420px] rounded-xl" />
      ) : leaveTypes.isError ? (
        <div className="mt-6">
          <LoadError
            message="Leave types didn’t load."
            onRetry={() => leaveTypes.refetch()}
          />
        </div>
      ) : (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 mt-6">
          {/* HR picks from everyone, a line manager from their team. */}
          <EmployeeSingleSelect name="employeeId" label="Employee" scope="team" />

          {/* Leave Type Field */}
          <FormField
            name="leaveTypeId"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Leave type</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select leave type" />
                  </SelectTrigger>
                  <SelectContent>
                    {(leaveTypes.data ?? []).map((lt) => (
                      <SelectItem key={lt.id} value={lt.id}>
                        {lt.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              name="startDate"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} value={field.value || ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="endDate"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} value={field.value || ""} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            name="partialDay"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Partial day (optional)</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select AM or PM" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AM">AM</SelectItem>
                    <SelectItem value="PM">PM</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name="reason"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Reason</FormLabel>
                <FormControl>
                  <Textarea
                    className="h-36 resize-none"
                    {...field}
                    placeholder=""
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className="w-full">
            Submit request
          </Button>

          {error && <FormError message={error} />}
        </form>
      </Form>
      )}
    </GenericSheet>
  );
};
