"use client";

import { useRef } from "react";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import { CloseIcon, FileTextIcon } from "@/shared/ui/icons";

import type { ChatAttachment } from "../api";
import { fileSize } from "../format";

/** A file's kind, in words: "PDF", "Word document". */
function typeLabel(file: { contentType: string; fileName: string }) {
  const type = file.contentType;
  if (type === "application/pdf") return "PDF";
  if (type.includes("word")) return "Word document";
  if (type.includes("sheet") || type.includes("excel")) return "Spreadsheet";
  if (type.includes("presentation") || type.includes("powerpoint")) return "Presentation";
  if (type === "text/csv") return "CSV";
  if (type.startsWith("image/")) return "Photo";
  return file.fileName.split(".").pop()?.toUpperCase() ?? "File";
}

/**
 * Photos and documents in a message. Links are signed for about an hour; a
 * photo that fails to load calls `onExpired` once, to fetch fresh ones.
 */
export function MessageAttachments({
  files,
  mine = false,
  onExpired,
}: {
  files: ChatAttachment[];
  mine?: boolean;
  onExpired: () => void;
}) {
  const refreshed = useRef(false);
  const photos = files.filter((f) => f.kind === "image");
  const documents = files.filter((f) => f.kind !== "image");

  const relink = () => {
    if (refreshed.current) return;
    refreshed.current = true;
    onExpired();
  };

  return (
    <div className={cn("flex flex-col gap-1.5", mine ? "items-end" : "items-start")}>
      {photos.length ? (
        <div className={cn("grid gap-1", photos.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
          {photos.map((photo) => (
            <a
              key={photo.id}
              href={photo.url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn("block overflow-hidden rounded-2xl border border-line-soft bg-fill", focusRing)}
              aria-label={`Open ${photo.fileName}`}
            >
              {/* Signed S3 links change hourly, so next/image can't cache them. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={photo.fileName}
                loading="lazy"
                onError={relink}
                className={cn(
                  "object-cover",
                  photos.length > 1 ? "size-36 sm:size-40" : "max-h-72 max-w-[min(300px,60vw)]",
                )}
              />
            </a>
          ))}
        </div>
      ) : null}
      {documents.map((file) => (
        <a
          key={file.id}
          href={file.url}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "flex w-[min(300px,65vw)] items-center gap-3 rounded-2xl border border-line-soft bg-white px-3 py-2.5 text-left transition-colors hover:bg-fill",
            focusRing,
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <FileTextIcon className="size-[18px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] font-medium text-ink">{file.fileName}</span>
            <span className="block text-[12px] text-ink-3">
              {typeLabel(file)} · {fileSize(file.size)}
            </span>
          </span>
        </a>
      ))}
    </div>
  );
}

export type PendingFile = {
  key: string;
  name: string;
  size: number;
  image: boolean;
  /** A local preview for a photo, until it's sent. */
  previewUrl: string | null;
  status: "uploading" | "ready" | "failed";
  attachment?: ChatAttachment;
  error?: string;
};

/** Files picked for the next message, above the message box. */
export function PendingFiles({ files, onRemove }: { files: PendingFile[]; onRemove: (key: string) => void }) {
  if (!files.length) return null;
  return (
    <ul className="flex flex-wrap gap-2 pb-2" aria-label="Files to send">
      {files.map((file) => (
        <li
          key={file.key}
          className={cn(
            "relative flex max-w-[240px] items-center gap-2 rounded-xl border bg-white py-1.5 pl-1.5 pr-8",
            file.status === "failed" ? "border-danger/50" : "border-line-soft",
          )}
        >
          {file.previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={file.previewUrl} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
          ) : (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <FileTextIcon className="size-[18px]" />
            </span>
          )}
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-medium text-ink">{file.name}</span>
            <span
              className={cn("block truncate text-[12px]", file.status === "failed" ? "text-danger-ink" : "text-ink-3")}
              aria-live="polite"
            >
              {file.status === "uploading"
                ? "Uploading…"
                : file.status === "failed"
                  ? (file.error ?? "Didn’t upload")
                  : fileSize(file.size)}
            </span>
          </span>
          <button
            type="button"
            onClick={() => onRemove(file.key)}
            aria-label={`Remove ${file.name}`}
            className={cn(
              "absolute right-1.5 top-1.5 flex size-6 cursor-pointer items-center justify-center rounded-full text-ink-3 hover:bg-fill hover:text-ink",
              focusRing,
            )}
          >
            <CloseIcon className="size-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}
