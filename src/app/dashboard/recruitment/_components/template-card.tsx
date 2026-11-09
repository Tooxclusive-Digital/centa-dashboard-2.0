"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";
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
import { Button } from "@/shared/ui/button";
import { focusRing } from "@/shared/ui/focus-ring";
import { RowActions, type RowAction } from "@/shared/ui/row-actions";

/** A reusable hiring template: pipeline, scorecard, email or offer letter. */
export function TemplateCard({
  title,
  description,
  scope,
  isGlobal,
  meta,
  onOpen,
  actions,
}: {
  title: string;
  description?: string;
  scope: string;
  isGlobal: boolean;
  meta?: string;
  onOpen: () => void;
  actions: (RowAction | false | null | undefined)[];
}) {
  return (
    <article className="relative flex min-w-0 flex-col gap-3 rounded-[20px] border border-line-soft bg-white p-5 transition-colors hover:border-[#D3DAE0]">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 text-[15px] font-semibold text-ink">
          <button
            type="button"
            onClick={onOpen}
            className={cn(
              "max-w-full truncate rounded-sm text-left after:absolute after:inset-0 after:rounded-[20px] hover:text-primary",
              focusRing,
            )}
          >
            {title}
          </button>
        </h3>
        <div className="relative z-10 -mr-1 -mt-1 shrink-0">
          <RowActions label={`Actions for ${title}`} actions={actions} />
        </div>
      </div>
      <p className="line-clamp-2 min-h-10 text-sm leading-5 text-ink-2">{description || "No description"}</p>
      <div className="flex items-center justify-between gap-3 text-[13px] text-ink-3">
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold",
            isGlobal ? "bg-primary-soft text-primary" : "bg-[#F1F3F5] text-ink-2",
          )}
        >
          {scope}
        </span>
        {meta ? <span>{meta}</span> : null}
      </div>
    </article>
  );
}

/** Confirms deleting a template. Hosted inside the "..." menu. */
export function TemplateDeleteDialog({
  endpoint,
  refetchKey,
  noun,
}: {
  endpoint: string;
  refetchKey: string;
  noun: string;
}) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const remove = useDeleteMutation({
    endpoint,
    refetchKey,
    successMessage: `${noun.charAt(0).toUpperCase()}${noun.slice(1)} deleted`,
  });

  const confirm = async () => {
    setDeleting(true);
    await remove();
    setDeleting(false);
    setOpen(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm">
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this {noun}?</AlertDialogTitle>
          <AlertDialogDescription>This can’t be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Button onClick={confirm} isLoading={deleting} className="bg-danger text-white hover:bg-danger-ink">
            Delete
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export const TEMPLATE_GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3";
