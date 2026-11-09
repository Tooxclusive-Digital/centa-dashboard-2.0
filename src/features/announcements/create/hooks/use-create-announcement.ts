"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { marked } from "marked";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";

import { announcementSchema, type AnnouncementFormValues } from "@/schema/annoucement.schema";

import { useAnnouncementElements } from "../../form/hooks/use-announcement-elements";

type UploadImage = {
  name: string;
  type: string;
  base64: string;
} | null;

export function useCreateAnnouncement() {
  const router = useRouter();

  const [image, setImage] = useState<UploadImage>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSubmitting, setAiSubmitting] = useState(false);

  const form = useForm<AnnouncementFormValues>({
    resolver: zodResolver(announcementSchema),
    defaultValues: { isPublished: false },
  });

  const elementsQuery = useAnnouncementElements();

  const createAnnouncement = useCreateMutation({
    endpoint: `/api/announcement`,
    successMessage: "Announcement published",
    refetchKey: "announcement",
    onSuccess: () => router.push("/dashboard/announcement"),
  });

  const generateAnnouncementBody = useCallback(
    async (title: string, category: string): Promise<string> => {
      setAiError(null);
      setAiSubmitting(true);

      try {
        const res = await fetch("/api/generate-body", {
          method: "POST",
          body: JSON.stringify({ title, category }),
          headers: { "Content-Type": "application/json" },
        });

        const json = await res.json();
        return json.body ?? "";
      } catch (err) {
        setAiError("AI generation failed");
        return "";
      } finally {
        setAiSubmitting(false);
      }
    },
    [],
  );

  const applyAiSuggestion = useCallback(async (): Promise<void> => {
    setAiError(null);

    const title = form.getValues("title");
    const categoryId = form.getValues("categoryId");

    if (!title) {
      setAiError("Add a title first.");
      return;
    }

    const categoryName =
      elementsQuery.data?.categories.find((c) => c.id === categoryId)?.name ??
      "All";

    const aiContent = await generateAnnouncementBody(title, categoryName);

    if (!aiContent) {
      setAiError("AI generation failed");
      return;
    }

    const htmlContent = await marked(aiContent);
    form.setValue("body", htmlContent);
  }, [elementsQuery.data?.categories, form, generateAnnouncementBody]);

  const onSubmit = useCallback(
    async (values: AnnouncementFormValues): Promise<void> => {
      setError(null);

      if (!values.categoryId) {
        form.setError("categoryId", { message: "Choose a category" });
        return;
      }

      await createAnnouncement(
        {
          ...values,
          image: image?.base64 || "",
          publishedAt: values.publishedAt || new Date().toISOString(),
        },
        setError,
        form.reset,
      );
    },
    [createAnnouncement, form, image?.base64],
  );

  return useMemo(
    () => ({
      form,
      image,
      setImage,
      error,
      aiError,
      aiSubmitting,
      elementsQuery,
      onSubmit,
      applyAiSuggestion,
      refetchElements: elementsQuery.refetch,
    }),
    [
      form,
      image,
      error,
      aiError,
      aiSubmitting,
      elementsQuery,
      onSubmit,
      applyAiSuggestion,
    ],
  );
}
