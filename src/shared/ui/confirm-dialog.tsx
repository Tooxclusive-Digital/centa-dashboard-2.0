"use client";

import * as React from "react";

import { Button } from "@/shared/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog";
import FormError from "@/shared/ui/form-error";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

export type ConfirmDialogProps = {
  title: string;
  description?: React.ReactNode;
  /** The confirm button's label. */
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button. On by default: most confirms delete something. */
  destructive?: boolean;
  /**
   * Runs on confirm. The dialog stays open, showing progress, until it
   * finishes; it closes unless this returns false or throws.
   */
  onConfirm: () => Promise<boolean | void> | boolean | void;
  /** Shows the dialog but won't confirm (say why in the description). */
  confirmDisabled?: boolean;
  /** What opens it. Not drawn when a row menu opens it instead. */
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/**
 * The one "are you sure?" dialog. Focus starts on Cancel, clicking outside
 * doesn't dismiss it, and a failure is shown in the dialog rather than
 * after it has closed.
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  destructive = true,
  onConfirm,
  confirmDisabled = false,
  trigger,
  open: openProp,
  onOpenChange,
}: ConfirmDialogProps) {
  const [ownOpen, setOwnOpen] = React.useState(false);
  const open = openProp ?? ownOpen;
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const setOpen = (next: boolean) => {
    if (busy && !next) return;
    if (next) setError(null);
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await onConfirm();
      if (result !== false) {
        if (openProp === undefined) setOwnOpen(false);
        onOpenChange?.(false);
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {trigger ? <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger> : null}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? <AlertDialogDescription>{description}</AlertDialogDescription> : null}
        </AlertDialogHeader>
        {error ? <FormError message={error} /> : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{cancelLabel}</AlertDialogCancel>
          <Button variant={destructive ? "destructive" : "default"} isLoading={busy} disabled={confirmDisabled} onClick={confirm}>
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
