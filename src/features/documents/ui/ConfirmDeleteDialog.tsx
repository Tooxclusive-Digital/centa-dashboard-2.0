"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { useState } from "react";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";

interface ConfirmDeleteDialogProps {
  id: string;
  type: "folder" | "file";
}

export function ConfirmDeleteDialog({ id, type }: ConfirmDeleteDialogProps) {
  const [open, setOpen] = useState(false);

  const deleteAny = useDeleteMutation({
    endpoint: `/api/documents/${type === "folder" ? "folders" : "files"}/${id}`,
    successMessage: type === "folder" ? "Folder deleted" : "File deleted",
    refetchKey: "folders",
  });

  const handleDelete = async () => {
    await deleteAny();
    setOpen(false);
  };

  const label = type === "folder" ? "folder" : "file";

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm">
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this {label}?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone.{" "}
            {type === "folder"
              ? "Make sure the folder is empty before deleting."
              : "The file will be permanently removed."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-danger text-white hover:bg-danger-ink"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
