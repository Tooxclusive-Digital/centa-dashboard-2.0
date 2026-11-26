"use client";

import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Button } from "@/shared/ui/button";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";

interface ConfirmDeleteDialogProps {
  id: string;
  type: "folder" | "file";
}

export function ConfirmDeleteDialog({ id, type }: ConfirmDeleteDialogProps) {
  const remove = useDeleteMutation({
    endpoint: `/api/documents/${type === "folder" ? "folders" : "files"}/${id}`,
    successMessage: type === "folder" ? "Folder deleted" : "File deleted",
    refetchKey: "folders",
  });

  return (
    <ConfirmDialog
      title={`Delete this ${type}?`}
      description={
        type === "folder"
          ? "This can’t be undone. Make sure the folder is empty first."
          : "The file will be permanently removed."
      }
      onConfirm={() => remove()}
      trigger={
        <Button variant="ghost" size="sm">
          Delete
        </Button>
      }
    />
  );
}
