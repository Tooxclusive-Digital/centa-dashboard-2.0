"use client";

import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Trash } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { useDeleteOfficeLocation } from "../hooks/use-delete-office-location";

export function DeleteOfficeLocationDialog({
  id,
  name,
}: {
  id: string;
  name: string;
}) {
  const { deleteOfficeLocation } = useDeleteOfficeLocation(id);
  const isHeadOffice = name === "Head Office";

  return (
    <ConfirmDialog
      title="Delete office location?"
      description={
        isHeadOffice
          ? "You can’t delete the Head Office location."
          : `“${name}” will be removed. This can’t be undone.`
      }
      confirmDisabled={isHeadOffice}
      onConfirm={() => deleteOfficeLocation()}
      trigger={
        <Button variant="ghost" aria-label="Delete">
          <Trash className="text-danger" />
        </Button>
      }
    />
  );
}
