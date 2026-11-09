"use client";

import { useReport } from "@/features/reports/hooks/use-report";

import type { CreateAnnouncementElements } from "../../types/create-elements.types";

/** The categories, departments and locations a post can be aimed at. */
export function useAnnouncementElements() {
  return useReport<CreateAnnouncementElements>(
    ["announcement", "create-elements"],
    "/api/announcement/create-elements",
  );
}
