"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { useReport } from "@/features/reports/hooks/use-report";
import { announcementSchema, type AnnouncementFormValues } from "@/schema/annoucement.schema";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";

import { useAnnouncementElements } from "../../form/hooks/use-announcement-elements";

type AnnouncementApi = AnnouncementFormValues & {
  id: string;
  image?: string | null;
};

type UploadImage = { name: string; type: string; base64: string } | null;

export function useEditAnnouncement() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [image, setImage] = useState<UploadImage>(null);

  const announcementQuery = useReport<{ announcement: AnnouncementApi }>(
    ["announcement", id, "edit"],
    `/api/announcement/${id}`,
  );
  const elementsQuery = useAnnouncementElements();
  const announcement = announcementQuery.data?.announcement;

  const form = useForm<AnnouncementFormValues>({
    resolver: zodResolver(announcementSchema),
  });

  // Once only: a background refetch must not wipe what's being typed.
  const loaded = useRef(false);
  useEffect(() => {
    if (!announcement || loaded.current) return;
    loaded.current = true;
    form.reset({
      ...announcement,
      publishedAt: announcement.publishedAt?.slice(0, 10) ?? undefined,
    });
  }, [announcement, form]);

  const updateAnnouncement = useUpdateMutation({
    endpoint: `/api/announcement/${id}`,
    successMessage: "Announcement updated",
    refetchKey: "announcement announcement-detail",
    onSuccess: () => router.push("/dashboard/announcement"),
  });

  const onSubmit = async (values: AnnouncementFormValues) => {
    await updateAnnouncement({ ...values, ...(image ? { image: image.base64 } : {}) });
  };

  return {
    form,
    onSubmit,
    image,
    setImage,
    announcement,
    elements: elementsQuery.data,
    isPending: announcementQuery.isPending || elementsQuery.isPending,
    retry: () => {
      announcementQuery.refetch();
      elementsQuery.refetch();
    },
  };
}
