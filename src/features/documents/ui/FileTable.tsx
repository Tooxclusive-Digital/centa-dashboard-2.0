"use client";

import { useId, useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";

import { cn } from "@/lib/utils";
import type { FileItem } from "@/features/documents/types/documents.type";
import { useFileView, type FileView } from "@/features/documents/hooks/use-file-view";
import { Button } from "@/shared/ui/button";
import { EmptyNote } from "@/shared/ui/dashboard-card";
import { formatDay } from "@/shared/ui/detail-row";
import { focusRing } from "@/shared/ui/focus-ring";
import { FileTextIcon, GridIcon, ListIcon } from "@/shared/ui/icons";
import { SortHeader } from "@/shared/ui/sort-header";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/shared/ui/toggle-group";

import { FileActions } from "./FileActions";
import { FileGrid, SortRow } from "./FileGrid";
import { COLUMN_ROW, COLUMNS_STICKY, HEAD_STICKY, LIST_ROW, PaneHead } from "./pane";
import { UploadDocumentDialog } from "./UploadDocumentDialog";

/** How many show at first, and how many more each time. Fills whole rows of two to six cards. */
const PAGE = 60;

/** Without the room for them (phones, and small laptops beside the folders), type and category go under the name. */
const WIDE_ONLY = "hidden whitespace-nowrap md:table-cell lg:hidden xl:table-cell";
const NARROW_ONLY = "md:hidden lg:block xl:hidden";

const columns: ColumnDef<FileItem>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Name" />,
    // Takes the width the other columns leave, and shortens a long name.
    meta: { className: "w-full max-w-0" },
    cell: ({ row }) => {
      const details = [row.original.type, row.original.category].filter(Boolean).join(" · ");
      return (
        <div className="flex min-w-0 items-center gap-2.5">
          <FileTextIcon className="size-[18px] shrink-0 text-ink-3" />
          <div className="min-w-0">
            <p className="truncate font-medium text-ink" title={row.original.name}>
              {row.original.name}
            </p>
            {details ? (
              <p className={cn("truncate text-xs capitalize text-ink-3", NARROW_ONLY)}>{details}</p>
            ) : null}
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "type",
    header: "Type",
    meta: { className: WIDE_ONLY },
    cell: ({ row }) => <span className="block max-w-[140px] truncate capitalize">{row.original.type || "–"}</span>,
  },
  {
    accessorKey: "category",
    header: "Category",
    meta: { className: WIDE_ONLY },
    cell: ({ row }) => <span className="block max-w-[140px] truncate capitalize">{row.original.category || "–"}</span>,
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <SortHeader column={column} label="Uploaded" />,
    meta: { className: "whitespace-nowrap" },
    sortingFn: "datetime",
    cell: ({ row }) => formatDay(row.original.createdAt),
  },
  {
    id: "actions",
    // Wide enough for the upload button that sits over it.
    header: () => (
      <div className="w-[124px]">
        <span className="sr-only">Actions</span>
      </div>
    ),
    meta: { className: "pl-0 pr-2" },
    cell: ({ row }) => <FileActions file={row.original} />,
  },
];

const searchText = (file: FileItem) => [file.name, file.type, file.category].join(" ").toLowerCase();

const VIEWS: { value: FileView; label: string; icon: typeof GridIcon }[] = [
  { value: "grid", label: "Grid", icon: GridIcon },
  { value: "list", label: "List", icon: ListIcon },
];

function ViewSwitch({ view, onChange }: { view: FileView; onChange: (view: FileView) => void }) {
  return (
    <ToggleGroup
      type="single"
      aria-label="Show files as"
      value={view}
      // Pressing the current one would clear it; one is always on.
      onValueChange={(value) => value && onChange(value as FileView)}
      className="h-9 shrink-0 gap-0.5 rounded-xl bg-fill p-0.5"
    >
      {VIEWS.map(({ value, label, icon: Icon }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          aria-label={label}
          title={label}
          className={cn(
            "h-8 min-w-9 cursor-pointer rounded-[10px] text-ink-3 hover:bg-transparent hover:text-ink focus-visible:ring-0 data-[state=on]:bg-white data-[state=on]:text-primary data-[state=on]:shadow-xs",
            focusRing,
          )}
        >
          <Icon />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

const countOf = (n: number) => `${n} ${n === 1 ? "file" : "files"}`;

/** The right half of Docs: the open folder's files. Key it by folder, so its search starts empty. */
export function FileTable({
  folderId,
  title,
  files,
  toTop,
}: {
  folderId: string | null;
  title: string;
  files: FileItem[];
  /** Back to the first file, for when what's listed changes far down the page. */
  toTop: () => void;
}) {
  const titleId = useId();
  const [view, setView] = useFileView();
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [sorting, setSorting] = useState<SortingState>([{ id: "createdAt", desc: true }]);

  const query = search.trim().toLowerCase();
  const found = useMemo(
    () => (query ? files.filter((file) => searchText(file).includes(query)) : files),
    [files, query],
  );

  const table = useReactTable({
    data: found,
    columns,
    state: { sorting },
    onSortingChange: (next) => {
      toTop();
      setSorting(next);
    },
    getRowId: (file) => file.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  const rows = table.getRowModel().rows;
  const shown = rows.slice(0, limit);

  return (
    <section aria-labelledby={titleId} className="min-w-0">
      <PaneHead
        id={titleId}
        className={HEAD_STICKY}
        title={title}
        note={query ? `${found.length} of ${countOf(files.length)}` : countOf(files.length)}
        search={search}
        onSearch={(value) => {
          toTop();
          setSearch(value);
          setLimit(PAGE);
        }}
        searchLabel="Search files"
        searchClassName="min-w-0 flex-1 sm:w-56 sm:flex-none"
        controls={
          <ViewSwitch
            view={view}
            onChange={(next) => {
              toTop();
              setView(next);
            }}
          />
        }
      />
      {/* Laid over the right end of the row below, so it's in one place in either view. */}
      <div className={cn(COLUMNS_STICKY, "pointer-events-none z-20 flex h-0 justify-end pr-4")}>
        <div className={cn("pointer-events-auto flex shrink-0 items-center border-b border-transparent", COLUMN_ROW)}>
          <UploadDocumentDialog folderId={folderId} folderName={title} />
        </div>
      </div>
      <SortRow
        className={view === "list" ? "sm:hidden" : undefined}
        sorting={sorting}
        onSort={table.setSorting}
      />
      {view === "grid" ? (
        shown.length > 0 && <FileGrid labelledBy={titleId} files={shown.map((row) => row.original)} />
      ) : (
        // Separate borders: with shared ones a row is a pixel taller than its height.
        <table aria-labelledby={titleId} className="w-full border-separate border-spacing-0 text-sm">
          <TableHeader className={cn(COLUMNS_STICKY, "max-sm:hidden")}>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={cn(
                      "border-b border-line-faint py-0 [&_button]:h-8 [&_button]:text-[13px]",
                      COLUMN_ROW,
                      header.column.columnDef.meta?.className,
                    )}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {shown.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      "border-b border-line-faint py-0 text-ink-2",
                      LIST_ROW,
                      cell.column.columnDef.meta?.className,
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </table>
      )}
      {rows.length === 0 ? (
        <EmptyNote>{query ? "No files match that search." : "No files in this folder yet."}</EmptyNote>
      ) : null}
      {rows.length > shown.length ? (
        <div className="flex items-center justify-center gap-3 p-4 text-[13px] text-ink-3">
          <span>
            Showing {shown.length} of {rows.length}
          </span>
          <Button variant="outline" size="sm" onClick={() => setLimit(limit + PAGE)}>
            Show more
          </Button>
        </div>
      ) : null}
    </section>
  );
}
