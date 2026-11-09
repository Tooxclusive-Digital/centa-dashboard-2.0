"use client";

import BackButton from "@/shared/ui/back-button";
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Mustache from "mustache";
import { Button } from "@/shared/ui/button";
import { FormActions } from "@/shared/ui/form-actions";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { RichTextEditor } from "@/shared/ui/rich-text-editor";
import { OFFER_LETTER_VARIABLES } from "@/shared/constants/offerLetterVariables";
import PageHeader from "@/shared/ui/page-header";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { formatSource } from "@/shared/utils/formatSource";
import { CentaAIButton } from "@/shared/ui/centa-ai";
import { useRouter } from "next/navigation";
import Link from "next/link";
import RenderHtml from "@/shared/ui/render-html";
import { buildTemplatePreviewData } from "../../offers/_components/buildTemplatePreviewData";

const templateSchema = z
  .object({
    name: z.string().min(1),
    content: z.string().min(1),
  })
  .superRefine((val, ctx) => {
    const usedVars = Array.from(val.content.matchAll(/{{\s*(.*?)\s*}}/g)).map(
      ([, varName]) => varName,
    );

    const allowed = new Set<string>(OFFER_LETTER_VARIABLES);
    const invalid = usedVars.filter((v) => !allowed.has(v));

    if (invalid.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["content"],
        message: `Invalid variables used: ${invalid.join(", ")}`,
      });
    }
  });

export default function OfferTemplateCreate() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"create" | "preview" | "raw">(
    "create",
  );
  const [AiError, setAIError] = useState<string | null>(null);
  const form = useForm({
    resolver: zodResolver(templateSchema),
    defaultValues: { name: "", content: "" },
  });

  /* ---- variable picker ---- */
  const insertVariable = (varName: string) => {
    const curr = form.getValues("content") ?? "";
    form.setValue("content", `${curr} {{${varName}}}`);
  };

  /* ---- preview ---- */
  const content = form.watch("content");

  const previewHtml = (() => {
    try {
      const data = buildTemplatePreviewData(content);
      return Mustache.render(content, data);
    } catch {
      return "<p class='text-danger-ink'>Template syntax error</p>";
    }
  })();

  const handleCreateTemplate = useCreateMutation({
    endpoint: "/api/offer-letter/create-template",
    successMessage: "Template created successfully!",
    refetchKey: "offer-letter-templates",
    onSuccess: () => {
      form.reset();
      router.push("/dashboard/recruitment/offers");
    },
  });

  const onSubmit = async (vals: z.infer<typeof templateSchema>) => {
    await handleCreateTemplate(vals);
  };

  const generateTemplate = async (style: "professional" | "simple") => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/generate-offer-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ style }),
      });
      const { content } = await res.json();
      form.setValue("content", content);
      setAIError(null);
      setActiveTab("preview");
    } catch (error) {
      console.error("Error generating template:", error);
      form.setError("content", {
        type: "manual",
        message: "Failed to generate template. Please try again.",
      });
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <BackButton href="/dashboard/recruitment/offer-templates" label="Back to offer templates" className="mb-0" />
      <PageHeader
        title="Create offer letter template"
        description="Design and save reusable offer letter templates for your company."
      />
      <Form {...form}>
        <form id="offer-template-form" onSubmit={form.handleSubmit(onSubmit)}>
          <Tabs
            defaultValue="create"
            className="mt-5"
            value={activeTab}
            onValueChange={(val: string) =>
              setActiveTab(val as "create" | "preview" | "raw")
            }
          >
            <TabsList>
              <TabsTrigger value="create">Create</TabsTrigger>
              <TabsTrigger value="preview">Preview</TabsTrigger>
              <TabsTrigger value="raw">Raw HTML</TabsTrigger>
            </TabsList>
            <TabsContent value="create">
              {/* LEFT — editor */}
              <div className="grid grid-cols-12 gap-6 mt-10">
                <div className="col-span-8 space-y-6">
                  <FormField
                    name="name"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Template name</FormLabel>
                        <Input
                          placeholder="e.g. Senior Engineer Offer"
                          {...field}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    name="content"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center justify-between mb-2">
                          <FormLabel>Body</FormLabel>
                          <CentaAIButton
                            type="button"
                            onClick={() => generateTemplate("professional")}
                            isLoading={isLoading}
                            label="Write with Centa AI"
                          />
                          {AiError && (
                            <span className="text-danger-ink text-sm">
                              {AiError}
                            </span>
                          )}
                        </div>
                        <RichTextEditor
                          value={field.value ?? ""}
                          onChange={field.onChange}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* RIGHT — variable picker & actions */}
                <div className="col-span-4 space-y-6">
                  <div>
                    <p className="font-semibold mb-2">Insert Variable</p>
                    <Select onValueChange={insertVariable}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose variable" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60 overflow-y-auto">
                        {OFFER_LETTER_VARIABLES.map((v) => (
                          <SelectItem key={v} value={v}>
                            {formatSource(v)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* live preview */}

                </div>
              </div>
            </TabsContent>
            <TabsContent value="preview">
              <RenderHtml html={previewHtml} />
            </TabsContent>
            <TabsContent value="raw">
              <pre className="bg-surface p-4 overflow-x-auto text-xs h-full">
                {previewHtml}
              </pre>
            </TabsContent>
          </Tabs>
        </form>
      </Form>

      <FormActions>
        <Button type="submit" form="offer-template-form" isLoading={form.formState.isSubmitting}>
          Save template
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard/recruitment/offer-templates">Cancel</Link>
        </Button>
      </FormActions>
    </>
  );
}
