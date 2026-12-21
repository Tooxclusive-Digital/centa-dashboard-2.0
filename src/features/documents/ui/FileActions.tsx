"use client";

import type { FileItem } from "@/features/documents/types/documents.type";
import { ExternalLinkIcon, TrashIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";

import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";

/** A file's ⋯ menu, the same in the grid and the list. */
export function FileActions({ file }: { file: FileItem }) {
  return (
    <RowActions
      label={`Actions for ${file.name}`}
      actions={[
        { label: "Open file", icon: ExternalLinkIcon, href: file.url, external: true },
        {
          label: "Delete",
          icon: TrashIcon,
          destructive: true,
          host: <ConfirmDeleteDialog id={file.id} type="file" />,
        },
      ]}
    />
  );
}
