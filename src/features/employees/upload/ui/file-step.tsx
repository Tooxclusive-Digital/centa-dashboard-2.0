"use client";

import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import FormError from "@/shared/ui/form-error";
import { FileTextIcon, SpinnerIcon, UploadIcon } from "@/shared/ui/icons";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import { useReadUpload, useUploadTemplate } from "../api";
import type { FileRow } from "../fields";

const TYPES = {
  "text/csv": [".csv"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
  "application/vnd.ms-excel": [".xls"],
};

export function FileStep({ onRead }: { onRead: (file: { name: string; headers: string[]; rows: FileRow[] }) => void }) {
  const [error, setError] = useState("");
  const read = useReadUpload();
  const template = useUploadTemplate();

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: TYPES,
    multiple: false,
    disabled: read.isPending,
    onDrop: ([file], rejected) => {
      setError("");
      if (!file) {
        if (rejected.length) setError("Choose an Excel or CSV file.");
        return;
      }
      read.mutate(file, {
        onSuccess: ({ headers, rows }) =>
          rows.length ? onRead({ name: file.name, headers, rows }) : setError("That file has no rows under its headings."),
        onError: (problem) => setError(extractErrorMessage(problem)),
      });
    },
  });

  return (
    <div className="flex max-w-[840px] flex-col gap-4 sm:gap-5">
      {error ? <FormError message={error} /> : null}
      <DashboardCard
        title="Your staff list"
        description="Any layout works, as long as the first row is headings. You’ll match them up next."
      >
        <div
          {...getRootProps()}
          aria-label="Choose a spreadsheet"
          className={cn(
            "flex min-h-[220px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line bg-surface px-6 py-10 text-center hover:border-primary",
            isDragActive && "border-primary bg-primary-soft",
            focusRing,
          )}
        >
          <input {...getInputProps()} />
          <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary [&_svg]:size-6">
            {read.isPending ? <SpinnerIcon className="animate-spin" /> : <UploadIcon />}
          </span>
          <span className="text-[15px] font-semibold text-ink">
            {read.isPending ? "Reading your file…" : isDragActive ? "Drop it here" : "Drop your file here, or click to choose it"}
          </span>
          <span className="text-[13px] text-ink-3">Excel or CSV, up to 600 people</span>
        </div>
      </DashboardCard>

      <DashboardCard
        title="Starting from scratch?"
        description="Our template has your departments, job roles and offices to pick from. Only name, email and start date are needed."
        action={
          <Button
            variant="outline"
            isLoading={template.isPending}
            onClick={() => template.mutate(undefined, { onError: () => toast.error("The template didn’t download. Please try again.") })}
          >
            <FileTextIcon />
            Download template
          </Button>
        }
      >
        {null}
      </DashboardCard>
    </div>
  );
}
