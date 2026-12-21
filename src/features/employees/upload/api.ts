"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

import type { FileRow, UploadRow } from "./fields";

export const NAME_LISTS = ["departments", "jobRoles", "locations"] as const;
export type NameList = (typeof NAME_LISTS)[number];
/** For a new name in the file, the existing one to use instead. */
export type Choices = Partial<Record<NameList, Record<string, string>>>;

export type CheckedRow = {
  /** Counted from 1, in the order the rows were sent. */
  rowIndex: number;
  name: string;
  email: string;
  action: "add" | "update" | "skip";
  startDate?: string;
  department?: string;
  jobRole?: string;
  location?: string;
  warnings: string[];
  /** Why it would be left out. */
  error?: string;
};

export type NewName = { name: string; rows: number; suggestion?: string };

export type UploadCheck = {
  rows: CheckedRow[];
  counts: { add: number; update: number; skip: number };
  newNames: Record<NameList, NewName[]>;
};

export type UploadResult = {
  successCount: number;
  updatedCount: number;
  /** The people added, without any who have already left. */
  createdEmployeeIds: string[];
  /** How many get an email inviting them to sign in. */
  invitedCount: number;
  failedRows: { rowIndex: number; name?: string; email?: string; error: string }[];
  warnings: { rowIndex: number; field: string; message: string }[];
  addedNames: Record<NameList, number>;
};

/** The file's columns and rows. Nothing is saved. */
export function useReadUpload() {
  const axios = useAxiosAuth();
  return useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.append("file", file);
      const res = await axios.post("/api/employees/bulk/read", body);
      return res.data.data as { headers: string[]; rows: FileRow[] };
    },
  });
}

/** What adding these rows would do. `version` goes up whenever the rows or choices change. */
export function useUploadCheck(upload: string, version: number, rows: UploadRow[], choices: Choices) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["employee-upload-check", upload, version],
    queryFn: async () =>
      (await axios.post("/api/employees/bulk/check", { rows, choices })).data.data as UploadCheck,
    // The last answer stays up while a fix is checked.
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

export function useImportUpload() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: { rows: UploadRow[]; choices: Choices }) =>
      (await axios.post("/api/employees/bulk/import", body)).data.data as UploadResult,
    onSuccess: () => {
      for (const key of ["employees", "onboarding", "company-elements", "departments", "job-roles", "payroll"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}

/** The spreadsheet to fill in, with this company's own departments and roles to pick from. */
export function useUploadTemplate() {
  const axios = useAxiosAuth();
  return useMutation({
    mutationFn: async () => {
      const res = await axios.get("/api/employees/template", { responseType: "blob" });
      const url = URL.createObjectURL(res.data as Blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "centa-employees.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    },
  });
}
