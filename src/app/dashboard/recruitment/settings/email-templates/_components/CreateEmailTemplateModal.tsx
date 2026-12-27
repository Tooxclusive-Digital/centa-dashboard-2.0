"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Form,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { RichTextEditor } from "@/shared/ui/rich-text-editor";
import { useState } from "react";
import { marked } from "marked";
import FormError from "@/shared/ui/form-error";
import { CentaAIButton } from "@/shared/ui/centa-ai";

const emailTemplateSchema = z.object({
  name: z.string().min(1, "Name is required"),
  subject: z.string().min(1, "Subject is required"),
  body: z.string().min(1, "Body is required"),
});

type EmailTemplateInput = z.infer<typeof emailTemplateSchema>;

interface CreateEmailTemplateModalProps {
  open: boolean;
  setOpen: (value: boolean) => void;
}

const CreateEmailTemplateModal: React.FC<CreateEmailTemplateModalProps> = ({
  open,
  setOpen,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [AiError, setAIError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<EmailTemplateInput>({
    resolver: zodResolver(emailTemplateSchema),
    defaultValues: {
      name: "",
      subject: "",
      body: "",
    },
  });

  const createEmailTemplate = useCreateMutation({
    endpoint: "/api/interviews/email-templates",
    successMessage: "Email template created",
    refetchKey: "emailTemplates",
  });

  const onSubmit = async (data: EmailTemplateInput) => {
    await createEmailTemplate(data);
    setOpen(false);
    setError(null);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={(open) => !open && setOpen(false)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create email template</DialogTitle>
        </DialogHeader>
          <Form {...form}>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <Label>Name</Label>
                      <Input {...field} />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <Label>Subject</Label>
                      <Input {...field} />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="body"
                render={({ field }) => (
                  <FormItem>
                    <div className="space-y-2 flex items-center justify-between">
                      <FormLabel>Body</FormLabel>
                      {AiError && <FormError message={AiError} />}
                      <CentaAIButton
                        type="button"
                        onClick={async () => {
                          const name = form.getValues("name");
                          const subject = form.getValues("subject");
                          if (!name || !subject) {
                            setAIError("Please fill name and subject first.");
                            return;
                          }
                          setIsSubmitting(true);
                          setAIError(null);
                          const res = await fetch("/api/email-templates", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              name: name,
                              jobTitle: subject,
                            }),
                          });
                          const data = await res.json();
                          setIsSubmitting(false);
                          if (!res.ok) {
                            setAIError(data.error || "AI generation failed.");
                            return;
                          }
                          const htmlContent = await marked(data.body);
                          form.setValue("body", htmlContent);
                        }}
                        isLoading={isSubmitting}
                        label="Write with Centa AI"
                      />
                    </div>
                    <RichTextEditor value={field.value} onChange={field.onChange} />
                    <FormDescription>
                      These are filled in when it’s sent: {"{{candidateName}}, {{jobTitle}}, {{stage}}, {{interviewDate}}, {{interviewTime}}, {{interviewMode}}, {{meetingLink}}, {{onsiteLocation}}, {{recruiterName}} and {{companyName}}"}.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </Form>
          {error && <FormError message={error} />}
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
};

export default CreateEmailTemplateModal;
