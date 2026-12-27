"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { useEffect, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from "@/shared/ui/select";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { isAxiosError } from "@/lib/axios";
import { MultiSelect } from "@/shared/ui/multi-select";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import ScorecardTemplateSelector from "./ScorecardTemplateSelector";
import EmailTemplateSelector from "./EmailTemplateSelector";
import { BookingCalendarNote, BusyWarning } from "@/features/integrations/ui/booking-calendar";

const scheduleSchema = z.object({
  scheduledFor: z.string().min(1, "Required"),
  durationMins: z.coerce.number().min(1, "Must be at least 1"),
  interviewerIds: z.array(z.string()).min(1, "Select at least one interviewer"),
  interviewerEmails: z.array(z.string().email()).optional().default([]), // ensures it's always an array
  scorecardTemplateId: z.string().uuid("Invalid UUID"),
  mode: z.enum(["virtual", "onsite", "phone"]),
  manualLink: z.string().optional(), // for manual links
  emailTemplateId: z.string().uuid("Invalid UUID").optional(), // optional email template ID
});

type ScheduleFormValues = z.infer<typeof scheduleSchema>;

/** The interview is booked either way; the email may not have gone. */
function warnIfUntold(result: unknown) {
  const { data } = result as { data?: { candidateTold?: string } };
  if (data?.candidateTold === "failed") {
    toast.error("The candidate’s email didn’t send", {
      description: "The interview is booked. Write to them from their Messages tab.",
    });
  }
}

interface ScheduleInterviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  applicationId: string;
  stage: "phone_screen" | "tech" | "onsite" | "final";
  candidateEmail: string;
  /** No longer used: the API keeps the calendar event in step. */
  eventId?: string;
  interviewId?: string; // Optional prop for rescheduling
}

export function ScheduleInterviewModal({
  isOpen,
  onClose,
  onSuccess,
  applicationId,
  stage,
  candidateEmail,
  interviewId,
}: ScheduleInterviewModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const axiosInstance = useAxiosAuth();
  const { data: session, status } = useSession();

  const fetchPipelineTemplates = async () => {
    try {
      const res = await axiosInstance.get(
        "/api/interviews/scorecards-templates",
      );
      return res.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return [];
      }
    }
  };

  const fetchEmailTemplates = async () => {
    try {
      const res = await axiosInstance.get("/api/interviews/email-templates");
      return res.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return [];
      }
    }
  };

  const fetchCompanyUsers = async () => {
    try {
      const res = await axiosInstance.get("/api/auth/company-users");
      return res.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return [];
      }
    }
  };

  const {
    data: users,
    isLoading: isLoadingUsers,
    isError: isErrorUsers,
  } = useQuery<
    {
      id: string;
      first_name: string;
      last_name: string;
      email: string;
    }[]
  >({
    queryKey: ["user"],
    queryFn: fetchCompanyUsers,
    enabled: !!session?.backendTokens?.accessToken,
  });

  const {
    data: scoreCards,
    isLoading: isLoadingScoreCards,
    isError,
  } = useQuery({
    queryKey: ["scoreCards"],
    queryFn: () => fetchPipelineTemplates(),
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  const { data: emailTemplates, isLoading: isLoadingEmailTemplates } = useQuery(
    {
      queryKey: ["emailTemplates"],
      queryFn: () => fetchEmailTemplates(),
      enabled: Boolean(session?.backendTokens?.accessToken),
    },
  );

  const form = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      scheduledFor: "",
      durationMins: 30,
      interviewerIds: [],
      scorecardTemplateId: "",
      mode: "virtual",
    },
  });

  useEffect(() => {
    if (candidateEmail) {
      form.setValue("interviewerEmails", [candidateEmail]); // 👈 pre-fill with candidate's email
    }
  }, [candidateEmail, form]);

  const saveInterview = useCreateMutation({
    endpoint: "/api/interviews/schedule",
    successMessage: "Interview scheduled successfully",
    onSuccess: (created) => {
      warnIfUntold(created);
      if (onSuccess) onSuccess();
      onClose();
    },
  });

  const rescheduleInterview = useUpdateMutation({
    endpoint: `/api/interviews/${interviewId}/reschedule`,
    successMessage: "Interview rescheduled successfully",
    onSuccess: (updated) => {
      warnIfUntold(updated);
      if (onSuccess) onSuccess();
      onClose();
    },
    refetchKey: "candidate-application",
  });

  const onSubmit = async (values: ScheduleFormValues) => {
    setIsLoading(true);
    // The API puts it on the scheduler's connected calendar, inviting the
    // candidate and interviewers, with a video link for virtual interviews.
    const payload = {
      applicationId,
      stage,
      scheduledFor: new Date(values.scheduledFor).toISOString(),
      durationMins: values.durationMins,
      interviewerIds: values.interviewerIds,
      scorecardTemplateId: values.scorecardTemplateId,
      emailTemplateId: values.emailTemplateId || undefined,
      mode: values.mode,
      meetingLink: values.manualLink?.trim() || undefined,
    };
    try {
      if (interviewId) await rescheduleInterview(payload);
      else await saveInterview(payload);
    } finally {
      setIsLoading(false);
    }
  };

  const watchedTime = form.watch("scheduledFor");
  const watchedMinutes = Number(form.watch("durationMins")) || 30;
  const watchedInterviewers = form.watch("interviewerIds");
  const watchedMode = form.watch("mode");
  const watchedTemplate = form.watch("emailTemplateId");

  if (
    status === "loading" ||
    isLoadingScoreCards ||
    isLoadingEmailTemplates ||
    isLoadingUsers
  )
    return <Skeleton className="h-[420px] rounded-[20px]" />;
  if (isError || isErrorUsers) return <p>Error loading data</p>;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{interviewId ? "Reschedule interview" : "Schedule interview"}</DialogTitle>
        </DialogHeader>
          <Form {...form}>
            <form className="space-y-4 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="scheduledFor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date & time</FormLabel>
                      <FormControl>
                        <Input
                          type="datetime-local"
                          {...field}
                          defaultValue="10:30:00"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="durationMins"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duration (mins)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} min={1} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="interviewerIds" // <- still storing IDs!
                render={({ field }) => (
                  <FormItem className="w-[400px]">
                    <FormLabel>Interviewer</FormLabel>
                    <FormControl>
                      <MultiSelect
                        placeholder="Select interviewers"
                        options={
                          users
                            ? users.map((interviewer) => ({
                                label: `${interviewer.first_name} ${interviewer.last_name}`,
                                value: interviewer.id,
                              }))
                            : []
                        }
                        selectedOptions={field.value}
                        setSelectedOptions={(selected) => {
                          // Ensure candidate email stays in the list
                          const selectedArray =
                            typeof selected === "function"
                              ? selected(field.value)
                              : selected;
                          const filtered = selectedArray.filter(
                            (email) => email !== candidateEmail,
                          );
                          field.onChange([...filtered]);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="interviewerEmails"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Attendees </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="john@example.com, jane@example.com"
                        {...field}
                        disabled={!!candidateEmail} // Disable if candidateEmail is provided
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="scorecardTemplateId"
                render={({ field }) => (
                  <ScorecardTemplateSelector
                    value={field.value}
                    onChange={field.onChange}
                    scorecards={scoreCards}
                  />
                )}
              />

              <FormField
                control={form.control}
                name="emailTemplateId"
                render={({ field }) => (
                  <EmailTemplateSelector
                    value={field.value}
                    onChange={field.onChange}
                    templates={emailTemplates}
                  />
                )}
              />

              <FormField
                control={form.control}
                name="manualLink"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Meeting link (optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="https://meet.example.com/..." {...field} />
                    </FormControl>
                    <FormDescription>
                      Leave empty to get one from your connected calendar.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="mode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Interview mode</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <span>{field.value}</span>
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="virtual">Virtual</SelectItem>
                        <SelectItem value="onsite">Onsite</SelectItem>
                        <SelectItem value="phone">Phone</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
          <div className="flex flex-col gap-3">
            <BusyWarning
              userIds={[
                ...(session?.user?.id ? [session.user.id] : []),
                ...(watchedInterviewers ?? []),
              ]}
              start={watchedTime ? new Date(watchedTime) : null}
              minutes={watchedMinutes}
            />
            <BookingCalendarNote
              feature="interviews"
              video={watchedMode === "virtual"}
              fallback={
                watchedTemplate
                  ? "The candidate gets the email you chose as soon as you book."
                  : "Choose an email template to tell the candidate, or write to them from their Messages tab."
              }
            />
          </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={form.handleSubmit(onSubmit)} isLoading={isLoading}>
            Schedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
