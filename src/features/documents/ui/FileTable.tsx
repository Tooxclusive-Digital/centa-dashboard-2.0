"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { FileText } from "lucide-react";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import type { FileItem } from "@/features/documents/types/documents.type";
import { DataTable } from "@/shared/ui/data-table";
import { ExternalLinkIcon, TrashIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";

import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";

const columns: ColumnDef<FileItem>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Name" />,
    cell: ({ row }) => (
      <div className="flex min-w-0 items-center gap-2.5">
        <FileText className="size-[18px] shrink-0 text-ink-3" />
        <span className="truncate font-medium text-ink">{row.original.name}</span>
      </div>
    ),
  },
  {
    accessorKey: "type",
    header: "Type",
    cell: ({ row }) => <span className="capitalize">{row.original.type || "–"}</span>,
  },
  {
    accessorKey: "category",
    header: "Category",
    cell: ({ row }) => <span className="capitalize">{row.original.category || "–"}</span>,
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <SortHeader column={column} label="Uploaded" />,
    cell: ({ row }) => <span className="whitespace-nowrap">{formatDay(row.original.createdAt)}</span>,
  },
  {
    id: "actions",
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[
          { label: "Open file", icon: ExternalLinkIcon, href: row.original.url, external: true },
          {
            label: "Delete",
            icon: TrashIcon,
            destructive: true,
            host: <ConfirmDeleteDialog id={row.original.id} type="file" />,
          },
        ]}
      />
    ),
  },
];

export function FileTable({ files }: { files: FileItem[] }) {
  return (
    <DataTable columns={columns} data={files} filterKey="name" filterPlaceholder="Search files" />
  );
}
