"use client";

import { useEffect, useState } from "react";

import type { FolderItem } from "@/features/documents/types/documents.type";
import { useReport } from "@/features/reports/hooks/use-report";

export function useFolders() {
  const query = useReport<FolderItem[]>(["folders"], "/api/documents/folders");
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeFolderId && query.data?.length) setActiveFolderId(query.data[0].id);
  }, [query.data, activeFolderId]);

  return {
    folders: query.data ?? [],
    isPending: query.isPending,
    failed: !query.isPending && !query.data,
    refetch: query.refetch,
    activeFolderId,
    setActiveFolderId,
  };
}
