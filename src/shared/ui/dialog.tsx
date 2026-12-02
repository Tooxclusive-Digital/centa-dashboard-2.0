"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

import {
  OverlayClose,
  OverlayContent,
  OverlayDescription,
  OverlayRoot,
  OverlayTitle,
  OverlayTrigger,
} from "./overlay/overlay";
import {
  OverlayCloseButton,
  OverlayFooter,
  OverlayHeader,
  descriptionClass,
  titleClass,
} from "./overlay/overlay-parts";

type ContentProps = Omit<React.HTMLAttributes<HTMLDivElement>, "role">;

/**
 * A centred dialog. Built on Centa's own overlay (./overlay). Its one
 * column is the dialog's width: long content (a chosen option, say) is cut
 * short rather than widening it.
 */
const Dialog = OverlayRoot;
const DialogTrigger = OverlayTrigger;
const DialogClose = OverlayClose;

const DialogContent = React.forwardRef<HTMLDivElement, ContentProps>(
  ({ className, children, ...props }, ref) => (
    <OverlayContent
      ref={ref}
      variant="dialog"
      className={cn(
        "fixed left-1/2 top-1/2 grid grid-cols-[minmax(0,1fr)] max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-5 overflow-y-auto overscroll-contain rounded-[20px] border border-line-soft bg-white p-6 text-ink shadow-[0_24px_60px_rgba(20,33,43,0.18)]",
        className,
      )}
      {...props}
    >
      {children}
      <OverlayCloseButton />
    </OverlayContent>
  ),
);
DialogContent.displayName = "DialogContent";

const DialogHeader = OverlayHeader;
const DialogFooter = OverlayFooter;

const DialogTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => <OverlayTitle ref={ref} className={cn(titleClass, className)} {...props} />,
);
DialogTitle.displayName = "DialogTitle";

const DialogDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <OverlayDescription ref={ref} className={cn(descriptionClass, className)} {...props} />
  ),
);
DialogDescription.displayName = "DialogDescription";

export {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
