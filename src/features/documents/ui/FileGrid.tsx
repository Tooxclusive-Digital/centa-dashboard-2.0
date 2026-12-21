"use client";

import type { SortingState } from "@tanstack/react-table";

import type { FileItem } from "@/features/documents/types/documents.type";
import { cn } from "@/lib/utils";
import { formatDay } from "@/shared/ui/detail-row";
import { FileTextIcon } from "@/shared/ui/icons";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

import { FileActions } from "./FileActions";
import { COLUMN_ROW, COLUMNS_STICKY } from "./pane";

const SORTS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "name:asc", label: "Name, A to Z" },
  { value: "name:desc", label: "Name, Z to A" },
];

/** Takes the place of column names where there are none to sort by: the grid, and the list on a phone. */
export function SortRow({
  sorting,
  onSort,
  className,
}: {
  sorting: SortingState;
  onSort: (sorting: SortingState) => void;
  className?: string;
}) {
  const [current] = sorting;
  return (
    <div
      className={cn(
        "flex shrink-0 items-center border-b border-line-faint bg-subtle px-4 text-[13px] text-ink-3",
        COLUMN_ROW,
        COLUMNS_STICKY,
        className,
      )}
    >
      <span aria-hidden="true">Sort by</span>
      <Select
        value={current ? `${current.id}:${current.desc ? "desc" : "asc"}` : undefined}
        onValueChange={(value) => {
          const [id, direction] = value.split(":");
          onSort([{ id, desc: direction === "desc" }]);
        }}
      >
        <SelectTrigger
          aria-label="Sort files"
          className="mt-0 h-8 w-auto gap-1 rounded-lg border-0 bg-transparent px-2 py-0 text-[13px] font-semibold text-ink-2 hover:text-ink"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SORTS.map((sort) => (
            <SelectItem key={sort.value} value={sort.value}>
              {sort.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function FileCard({ file }: { file: FileItem }) {
  const details = [file.type, file.category].filter(Boolean).join(" · ");
  return (
    // Isolated, so its menu button never shows over the rows that stay put.
    <li className="relative isolate flex min-w-0 flex-col rounded-2xl border border-line-soft bg-white transition-colors hover:border-line-strong has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary/35">
      <div className="flex h-24 shrink-0 items-center justify-center rounded-t-[15px] bg-subtle text-ink-3">
        <FileTextIcon className="size-9" strokeWidth={1.4} />
      </div>
      <div className="flex flex-1 flex-col p-3">
        <p className="line-clamp-2 break-words text-sm font-medium leading-5 text-ink">
          {/* The link covers the card, so a click anywhere opens the file. */}
          <a
            href={file.url}
            target="_blank"
            rel="noopener noreferrer"
            title={file.name}
            className="outline-none after:absolute after:inset-0 after:rounded-2xl"
          >
            {file.name}
          </a>
        </p>
        {details ? <p className="mt-0.5 truncate text-xs capitalize text-ink-3">{details}</p> : null}
        <p className="mt-auto pt-2 text-xs text-ink-3">{formatDay(file.createdAt)}</p>
      </div>
      <div className="absolute right-1.5 top-1.5 z-10">
        <FileActions file={file} />
      </div>
    </li>
  );
}

export function FileGrid({ files, labelledBy }: { files: FileItem[]; labelledBy: string }) {
  return (
    <ul
      aria-labelledby={labelledBy}
      className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3 p-4 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))] sm:gap-4"
    >
      {files.map((file) => (
        <FileCard key={file.id} file={file} />
      ))}
    </ul>
  );
}
