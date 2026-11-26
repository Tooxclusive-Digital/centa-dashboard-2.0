"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import React, { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/shared/ui/select";
import { Form, FormField, FormItem, FormMessage } from "@/shared/ui/form";
import { Switch } from "@/shared/ui/switch"; // Add this import
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import Loading from "@/shared/ui/loading";
import { useQuery } from "@tanstack/react-query";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Competency } from "@/types/performance/question-competency.type";
import { Textarea } from "@/shared/ui/textarea";

/** A dropdown's choices, one per line, without blanks. */
const choicesFrom = (text?: string) =>
  (text ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const questionSchema = z
  .object({
    question: z.string().min(1, "Question is required"),
    type: z
      .enum(["text", "dropdown", "rating", "yes_no", "checkbox"])
      .default("text"),
    competencyId: z.string().uuid().optional(),
    isMandatory: z.boolean().optional(),
    allowNotes: z.boolean().optional(),
    options: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.type === "dropdown" && choicesFrom(value.options).length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Add at least two choices, one per line.",
      });
    }
  });

type QuestionInput = z.infer<typeof questionSchema>;

interface QuestionModalProps {
  open: boolean;
  setOpen: (value: boolean) => void;
  initialData?: Omit<QuestionInput, "options"> & { id: string; options?: string[] | null };
}

export default function QuestionModal({
  open,
  setOpen,
  initialData,
}: QuestionModalProps) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const form = useForm<QuestionInput>({
    resolver: zodResolver(questionSchema),
    defaultValues: {
      question: "",
      type: "text",
      isMandatory: false,
      allowNotes: false,
      options: "",
    },
  });

  // Populate form for edit
  useEffect(() => {
    if (initialData) {
      form.reset({
        question: initialData.question,
        type: initialData.type,
        competencyId: initialData.competencyId || "",
        isMandatory: initialData.isMandatory || false,
        allowNotes: initialData.allowNotes || false,
        options: (initialData.options ?? []).join("\n"),
      });
    }
  }, [initialData, form]);

  const create = useCreateMutation({
    endpoint: "/api/performance-seed/question",
    successMessage: "Question created",
    refetchKey: "competencies template-questions",
  });

  const update = useUpdateMutation({
    endpoint: `/api/performance-seed/question/${initialData?.id}`,
    successMessage: "Question updated",
    refetchKey: "competencies template-questions",
  });

  const onSubmit = async (data: QuestionInput) => {
    const payload = {
      ...data,
      options: data.type === "dropdown" ? choicesFrom(data.options) : undefined,
    };
    if (initialData) {
      await update(payload);
    } else {
      await create(payload);
    }
    setOpen(false);
    form.reset();
  };

  const {
    data: competencies,
    isLoading,
    isError,
  } = useQuery<Competency[]>({
    queryKey: ["feedback-competencies"],
    queryFn: async () => {
      const res = await axios.get("/api/performance-seed/only-competencies");
      return res.data.data;
    },
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  if (isLoading) return <Loading />;
  if (isError) return <p>Error loading questions.</p>;

  const inputTypes = [
    { label: "Text", value: "text" },
    { label: "Dropdown", value: "dropdown" },
    { label: "Rating", value: "rating" },
    { label: "Yes / No", value: "yes_no" },
  ];

  return (
    <Dialog open={open} onOpenChange={(open) => !open && setOpen(false)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create Question</DialogTitle>
        </DialogHeader>
          <Form {...form}>
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="question"
                render={({ field }) => (
                  <FormItem>
                    <Label>Question</Label>
                    <Input {...field} />
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <Label>Type</Label>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {inputTypes.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="competencyId"
                render={({ field }) => (
                  <FormItem>
                    <Label>Competency (optional)</Label>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value || ""}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a competency" />
                      </SelectTrigger>
                      <SelectContent>
                        {(competencies ?? []).map((comp) => (
                          <SelectItem key={comp.id} value={comp.id}>
                            {comp.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {form.watch("type") === "dropdown" ? (
                <FormField
                  control={form.control}
                  name="options"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="question-choices">Choices</Label>
                      <Textarea
                        id="question-choices"
                        rows={4}
                        placeholder={"Exceeds expectations\nMeets expectations\nBelow expectations"}
                        {...field}
                      />
                      <p className="text-[13px] text-ink-3">One choice per line.</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : null}

              <FormField
                control={form.control}
                name="isMandatory"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center space-x-4">
                      <Label className="text-lg">Is Mandatory</Label>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="allowNotes"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center space-x-6">
                      <Label className="text-lg">Allow Notes</Label>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </div>
                  </FormItem>
                )}
              />
            </div>
          </Form>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={form.handleSubmit(onSubmit)} isLoading={form.formState.isSubmitting} disabled={!form.formState.isValid}>
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
