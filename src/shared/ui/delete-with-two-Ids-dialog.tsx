"use client";

import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Button } from "@/shared/ui/button";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";
import { FaTrash } from "react-icons/fa";

type Props = {
  id1: string;
  id2: string;
  buildEndpoint: (id1: string, id2: string) => string;
  successMessage: string;
  refetchKey: string;
  confirmText?: string;
  title?: string;
  description?: string;
};

export function DeleteWithTwoIdsDialog({
  id1,
  id2,
  buildEndpoint,
  successMessage,
  refetchKey,
  confirmText = "Delete",
  title = "Are you sure?",
  description = "This action cannot be undone.",
}: Props) {
  const remove = useDeleteMutation({
    endpoint: buildEndpoint(id1, id2),
    successMessage,
    refetchKey,
  });

  return (
    <ConfirmDialog
      title={title}
      description={description}
      confirmLabel={confirmText}
      onConfirm={() => remove()}
      trigger={
        <Button variant="link" size="icon" aria-label="Delete" className="text-danger">
          <FaTrash />
        </Button>
      }
    />
  );
}
