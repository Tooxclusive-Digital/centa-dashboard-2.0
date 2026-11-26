"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { safeBack } from "@/shared/utils/safe-back";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { useReport } from "@/features/reports/hooks/use-report";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { EmployeeSingleSelect } from "@/shared/ui/employee-single-select";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { FormPage } from "@/shared/ui/form-page";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";

export const FEEDBACK_TYPES = ["self", "peer", "manager_to_employee", "employee_to_manager"] as const;
export type FeedbackType = (typeof FEEDBACK_TYPES)[number];

export const FEEDBACK_TYPE_LABELS: Record<FeedbackType, string> = {
  self: "Self",
  peer: "Peer",
  manager_to_employee: "Manager to employee",
  employee_to_manager: "Employee to manager",
};

const TITLES: Record<FeedbackType, string> = {
  self: "Self feedback",
  peer: "Feedback for a colleague",
  manager_to_employee: "Feedback for someone you manage",
  employee_to_manager: "Feedback for your manager",
};

type Question = {
  id: string;
  question: string;
  inputType: "text" | "textarea" | "file";
  order: number;
  required?: boolean;
};

const FORM_ID = "feedback-form";

function FeedbackForm({
  type,
  selfService,
  recipient,
  back,
}: {
  type: FeedbackType;
  selfService: boolean;
  recipient?: string;
  back?: string;
}) {
  const router = useRouter();
  const list = selfService ? "/ess/performance/feedback" : "/dashboard/performance/feedback";
  const base = back ?? list;
  // In the portal the server works out who self feedback is about.
  const pickRecipient = !(selfService && type === "self");

  const schema = z.object({
    recipientId: pickRecipient
      ? z.string({ required_error: "Choose who it’s for" }).uuid("Choose who it’s for")
      : z.string().optional(),
    isAnonymous: z.boolean(),
    shareScope: z.enum(["private", "managers", "person_managers", "team"]),
  });
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { recipientId: recipient, isAnonymous: false, shareScope: "private" },
  });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const questions = useReport<Question[]>(["feedback-questions", type], `/api/feedback-questions/type/${type}`);
  // The same settings the feedback list reads; anonymity is a company choice.
  const settings = useReport<{ allowAnonymous?: boolean }>(["feedback-settings"], "/api/feedback/settings");
  const allowAnonymous = settings.data?.allowAnonymous === true;
  const ordered = [...(questions.data ?? [])].sort((a, b) => a.order - b.order);

  const create = useCreateMutation({
    endpoint: "/api/feedback",
    successMessage: "Feedback sent",
    refetchKey: "feedbacks feedback-counts",
  });

  const onSubmit = async (values: Values) => {
    setError(null);
    const responses = ordered
      .map((question) => ({ questionId: question.id, answer: (answers[question.id] ?? "").trim() }))
      .filter((response) => response.answer);

    const missing = ordered.filter((question) => question.required && !answers[question.id]?.trim());
    if (missing.length) {
      setError(`Answer ${missing.length === 1 ? "the required question" : "every required question"} first.`);
      return;
    }
    if (!responses.length) {
      setError("Answer at least one question.");
      return;
    }

    const saved = await create({ ...values, type, responses }, setError);
    if (saved) router.push(base);
  };

  return (
    <FormPage
      backHref={base}
      backLabel={back ? "Back" : "Back to feedback"}
      title={TITLES[type]}
      description={`${FEEDBACK_TYPE_LABELS[type]} feedback`}
      formId={FORM_ID}
      submitLabel="Send feedback"
      isSubmitting={form.formState.isSubmitting}
      error={error}
    >
      <Form {...form}>
        <form id={FORM_ID} onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4 sm:gap-5">
          <DashboardCard title={pickRecipient ? "Who it’s for" : "Sharing"}>
            <div className="flex flex-col gap-4">
              {pickRecipient ? (
                <EmployeeSingleSelect name="recipientId" label="Employee" required />
              ) : null}

              <FormField
                control={form.control}
                name="shareScope"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Who can see it</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="private">Only them</SelectItem>
                        <SelectItem value="managers">Only their managers</SelectItem>
                        <SelectItem value="person_managers">Them and their managers</SelectItem>
                        <SelectItem value="team">Everyone in their department</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {pickRecipient && allowAnonymous ? (
                <FormField
                  control={form.control}
                  name="isAnonymous"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between gap-4 rounded-xl border border-line-soft px-4 py-3">
                      <div>
                        <FormLabel>Send anonymously</FormLabel>
                        <FormDescription>Your name won’t be shown with it.</FormDescription>
                      </div>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              ) : null}
            </div>
          </DashboardCard>

          <DashboardCard title="Questions">
            {questions.isPending ? (
              <Skeleton className="h-[200px] rounded-xl" />
            ) : !questions.data ? (
              <LoadError message="The questions didn’t load." onRetry={() => questions.refetch()} />
            ) : ordered.length === 0 ? (
              <EmptyNote>No questions are set up for this kind of feedback yet.</EmptyNote>
            ) : (
              <div className="flex flex-col gap-5">
                {ordered.map((question) => {
                  const id = `question-${question.id}`;
                  const value = answers[question.id] ?? "";
                  const set = (next: string) => setAnswers((prev) => ({ ...prev, [question.id]: next }));
                  return (
                    <div key={question.id} className="flex flex-col gap-2">
                      <Label htmlFor={id} className="text-sm font-semibold leading-snug text-ink">
                        {question.question}
                        {question.required ? <span className="ml-0.5 text-danger-ink">*</span> : null}
                      </Label>
                      {question.inputType === "textarea" ? (
                        <Textarea id={id} value={value} onChange={(e) => set(e.target.value)} className="min-h-28 resize-y" />
                      ) : (
                        <Input id={id} value={value} onChange={(e) => set(e.target.value)} />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </DashboardCard>
        </form>
      </Form>
    </FormPage>
  );
}

function FeedbackFormFromQuery({ selfService }: { selfService: boolean }) {
  const params = useSearchParams();
  const requested = params.get("type");
  const type = (FEEDBACK_TYPES as readonly string[]).includes(requested ?? "")
    ? (requested as FeedbackType)
    : "peer";
  return (
    <FeedbackForm
      key={type}
      type={type}
      selfService={selfService}
      recipient={params.get("recipient") ?? undefined}
      back={safeBack(params.get("back")) ?? undefined}
    />
  );
}

/** /feedback/new?type=…, in the dashboard and the employee portal. */
export function FeedbackFormPage({ selfService = false }: { selfService?: boolean }) {
  return (
    <Suspense fallback={null}>
      <FeedbackFormFromQuery selfService={selfService} />
    </Suspense>
  );
}
