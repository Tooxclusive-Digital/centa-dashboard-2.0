"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, parseISO } from "date-fns";

import { DetailRow } from "@/app/dashboard/performance/_components/detail-row";
import type { Leave } from "@/features/leave/types/leave.type";
import { Skeleton } from "@/shared/ui/dashboard-card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { LoadError } from "@/shared/ui/load-error";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";

import { useLeaveRequest } from "../hooks/use-leave-request";
import { useLeaveReviewActions } from "../hooks/use-leave-review-actions";
import { leaveFormSchema, LeaveFormType } from "../schema/schema";

interface EditRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  id: string | undefined;
  /** The row being reviewed, shown so the reviewer can see what they're deciding. */
  request?: Leave;
}

const EditRequestModal: React.FC<EditRequestModalProps> = ({
  isOpen,
  onClose,
  id,
  request,
}) => {
  const leaveQuery = useLeaveRequest(id, isOpen && !!id);
  const { approve, reject } = useLeaveReviewActions(id);

  const form = useForm<LeaveFormType>({
    resolver: zodResolver(leaveFormSchema),
    defaultValues: { review: "approved" },
  });

  const reviewStatus = form.watch("review");
  const currentStatus = leaveQuery.data?.status;
  const isFinal = currentStatus === "approved" || currentStatus === "rejected";

  const onSubmit = async (values: LeaveFormType) => {
    if (!id) return;

    if (values.review === "approved") {
      await approve();
      onClose();
      return;
    }

    await reject({ rejectionReason: values.rejectionReason });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Review leave request</DialogTitle>
        </DialogHeader>
          {request ? (
            <dl className="mt-2">
              <DetailRow label="Employee">
                <span className="capitalize">{request.employeeName}</span>
              </DetailRow>
              <DetailRow label="Type">
                <span className="capitalize">{request.leaveType}</span>
              </DetailRow>
              <DetailRow label="Dates">
                {format(parseISO(request.startDate), "d MMM")} –{" "}
                {format(parseISO(request.endDate), "d MMM yyyy")}
              </DetailRow>
              <DetailRow label="Days">{Number(request.totalDays)}</DetailRow>
              <DetailRow label="Reason">{request.reason || "–"}</DetailRow>
            </dl>
          ) : null}

          {leaveQuery.isPending ? (
            <Skeleton className="mt-4 h-[68px] rounded-xl" />
          ) : leaveQuery.isError ? (
            <div className="mt-4">
              <LoadError message="This request didn’t load." onRetry={() => leaveQuery.refetch()} />
            </div>
          ) : isFinal ? (
            <p className="mt-4 rounded-xl bg-surface px-4 py-3 text-sm text-ink-2">
              This request was already {currentStatus}, so it can’t be changed.
            </p>
          ) : (
            <Form {...form}>
              <form className="mt-4 flex w-full flex-col gap-5">
                <FormField
                  name="review"
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Decision</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a decision" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="approved">Approve</SelectItem>
                          <SelectItem value="rejected">Reject</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {reviewStatus === "rejected" ? (
                  <FormField
                    name="rejectionReason"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Reason (optional)</FormLabel>
                        <FormControl>
                          <Textarea className="h-28 resize-none" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                ) : null}
              </form>
            </Form>
          )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={form.handleSubmit(onSubmit)} isLoading={form.formState.isSubmitting} disabled={isFinal || !leaveQuery.data}>
            Save decision
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditRequestModal;
