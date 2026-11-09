"use client";

import { useParams } from "next/navigation";

import { useReport } from "@/features/reports/hooks/use-report";

import type { AnnouncementDetail } from "../../types/announcement-detail.types";

export function useAnnouncementDetail() {
  const { id } = useParams<{ id: string }>();
  return useReport<AnnouncementDetail>(["announcement-detail", id], `/api/announcement/${id}`);
}
