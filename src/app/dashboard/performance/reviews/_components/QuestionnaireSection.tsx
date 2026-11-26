"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { CheckIcon } from "@/shared/ui/icons";
import { Label } from "@/shared/ui/label";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Textarea } from "@/shared/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import CommentForm from "./CommentForm";
import StarRatingInput from "./StarRatingInput";
import type { QuestionGroups, ReviewQuestion } from "./detail/types";

const SAVE_DELAY_MS = 600;

type QuestionnaireFormProps = {
  questions: QuestionGroups;
  assessmentId: string;
  comment?: string;
  readOnly?: boolean;
};

function YesNoInput({
  question,
  value,
  disabled,
  onChange,
}: {
  question: ReviewQuestion;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <RadioGroup
      aria-label={question.question}
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      className="flex gap-6"
    >
      {["yes", "no"].map((option) => (
        <div key={option} className="flex items-center gap-2">
          <RadioGroupItem value={option} id={`${option}-${question.questionId}`} />
          <Label
            htmlFor={`${option}-${question.questionId}`}
            className="cursor-pointer text-sm capitalize text-ink-2"
          >
            {option}
          </Label>
        </div>
      ))}
    </RadioGroup>
  );
}

/** A dropdown question: one answer from its choices. */
function ChoiceInput({
  question,
  value,
  disabled,
  onChange,
}: {
  question: ReviewQuestion;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const choices = question.options ?? [];
  // An older typed answer that isn't one of the choices still shows.
  const all = value && !choices.includes(value) ? [...choices, value] : choices;
  return (
    <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger aria-label={question.question} className="max-w-md">
        <SelectValue placeholder="Choose an answer" />
      </SelectTrigger>
      <SelectContent>
        {all.map((choice) => (
          <SelectItem key={choice} value={choice}>
            {choice}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function QuestionnaireForm({
  questions,
  assessmentId,
  comment,
  readOnly = false,
}: QuestionnaireFormProps) {
  const axios = useAxiosAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.values(questions)
        .flat()
        .map((q) => [q.questionId, String(q.response ?? "")]),
    ),
  );
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  // One timer per question, so answering a second question can't cancel the first.
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const unsaved = useRef(0);

  const answer = (questionId: string, response: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: response }));
    setSaveState("saving");

    if (timers.current[questionId]) clearTimeout(timers.current[questionId]);
    else unsaved.current += 1;

    timers.current[questionId] = setTimeout(async () => {
      delete timers.current[questionId];
      try {
        await axios.post(`/api/assessment-responses/${assessmentId}/save`, {
          questionId,
          response,
        });
        queryClient.invalidateQueries({ queryKey: ["assessment", assessmentId] });
        unsaved.current -= 1;
        if (unsaved.current === 0) setSaveState("saved");
      } catch (error) {
        unsaved.current -= 1;
        setSaveState("idle");
        toast({
          title: "Answer not saved",
          description: extractErrorMessage(error),
          variant: "destructive",
        });
      }
    }, SAVE_DELAY_MS);
  };

  const groups = Object.entries(questions);

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <DashboardCard
        title="Values"
        description={readOnly ? "Answers given in this review" : "Answers save as you go"}
        action={
          saveState === "saving" ? (
            <span role="status" className="text-[13px] text-ink-3">
              Saving…
            </span>
          ) : saveState === "saved" ? (
            <span role="status" className="flex items-center gap-1.5 text-[13px] text-success-ink">
              <CheckIcon className="size-3.5" strokeWidth={2.5} />
              Saved
            </span>
          ) : undefined
        }
      >
        {groups.length === 0 ? <EmptyNote>No questions on this review.</EmptyNote> : null}

        {groups.map(([competency, items]) => {
          const answered = items.filter((q) => answers[q.questionId]?.trim()).length;
          return (
            <section
              key={competency}
              aria-label={competency}
              className="flex flex-col gap-5 border-t border-line-faint pt-5 first-of-type:border-t-0 first-of-type:pt-0"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-[17px] font-semibold tracking-[-0.01em] text-ink">
                  {competency}
                </h3>
                <span className="shrink-0 text-[13px] tabular-nums text-ink-3">
                  {answered} of {items.length} answered
                </span>
              </div>

              <ul className="flex flex-col gap-6">
                {items.map((q) => {
                  const value = answers[q.questionId] ?? "";
                  return (
                    <li key={q.questionId} className="flex flex-col gap-2.5">
                      <p className="text-[15px] font-medium leading-snug text-ink">
                        {q.question}
                        {q.isMandatory ? (
                          <span className="ml-2 text-[12.5px] font-semibold text-danger-ink">
                            Required
                          </span>
                        ) : null}
                      </p>
                      {q.type === "rating" ? (
                        <StarRatingInput
                          label={q.question}
                          value={Number(value) || 0}
                          disabled={readOnly}
                          onChange={(rating) => answer(q.questionId, String(rating))}
                        />
                      ) : q.type === "yes_no" ? (
                        <YesNoInput
                          question={q}
                          value={value}
                          disabled={readOnly}
                          onChange={(choice) => answer(q.questionId, choice)}
                        />
                      ) : q.type === "dropdown" && q.options?.length ? (
                        <ChoiceInput
                          question={q}
                          value={value}
                          disabled={readOnly}
                          onChange={(choice) => answer(q.questionId, choice)}
                        />
                      ) : (
                        <Textarea
                          aria-label={q.question}
                          placeholder="Write your answer…"
                          value={value}
                          disabled={readOnly}
                          onChange={(e) => answer(q.questionId, e.target.value)}
                          className="h-24 resize-none"
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </DashboardCard>

      <CommentForm
        name="questionnaireComment"
        assessmentId={assessmentId}
        comment={comment}
        readOnly={readOnly}
      />
    </div>
  );
}
