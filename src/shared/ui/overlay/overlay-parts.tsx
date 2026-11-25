"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import { CloseIcon } from "@/shared/ui/icons";

import { OverlayClose } from "./overlay";

/** The × in a dialog or sheet's corner. A direct child of the panel. */
export function OverlayCloseButton({ className }: { className?: string }) {
  return (
    <OverlayClose
      aria-label="Close"
      className={cn(
        "absolute right-3 top-3 flex size-8 cursor-pointer items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-[#F2F6F7] hover:text-ink",
        focusRing,
        className,
      )}
    >
      <CloseIcon className="size-4" strokeWidth={2} />
    </OverlayClose>
  );
}

export const OverlayHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col gap-1.5 pr-8 text-left", className)} {...props} />
);

export const OverlayFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)} {...props} />
);

export const titleClass = "font-display text-xl font-semibold leading-tight tracking-[-0.01em] text-ink";
export const descriptionClass = "text-sm text-ink-2";
