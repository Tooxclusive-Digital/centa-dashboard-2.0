"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/shared/ui/button";

import {
  OverlayClose,
  OverlayContent,
  OverlayDescription,
  OverlayRoot,
  OverlayTitle,
  OverlayTrigger,
} from "./overlay/overlay";
import { OverlayFooter, OverlayHeader, titleClass } from "./overlay/overlay-parts";

type ContentProps = Omit<React.HTMLAttributes<HTMLDivElement>, "role">;

/**
 * Asks for a decision. Unlike Dialog, clicking outside doesn't close it, and
 * focus starts on Cancel. Escape still cancels.
 */
const AlertDialog = OverlayRoot;
const AlertDialogTrigger = OverlayTrigger;

const AlertDialogContent = React.forwardRef<HTMLDivElement, ContentProps>(
  ({ className, ...props }, ref) => (
    <OverlayContent
      ref={ref}
      role="alertdialog"
      variant="dialog"
      closeOnBackdrop={false}
      className={cn(
        "fixed left-1/2 top-1/2 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-5 overflow-y-auto overscroll-contain rounded-[20px] border border-line-soft bg-white p-6 text-ink shadow-[0_24px_60px_rgba(20,33,43,0.18)]",
        className,
      )}
      {...props}
    />
  ),
);
AlertDialogContent.displayName = "AlertDialogContent";

const AlertDialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <OverlayHeader className={cn("pr-0", className)} {...props} />
);
const AlertDialogFooter = OverlayFooter;

const AlertDialogTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => <OverlayTitle ref={ref} className={cn(titleClass, className)} {...props} />,
);
AlertDialogTitle.displayName = "AlertDialogTitle";

const AlertDialogDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <OverlayDescription ref={ref} className={cn("text-[15px] text-ink-2", className)} {...props} />
  ),
);
AlertDialogDescription.displayName = "AlertDialogDescription";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean };

/** Runs its onClick, then closes (unless the handler calls preventDefault). */
const AlertDialogAction = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, ...props }, ref) => (
  <OverlayClose ref={ref} className={cn(buttonVariants(), className)} {...props} />
));
AlertDialogAction.displayName = "AlertDialogAction";

const AlertDialogCancel = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, ...props }, ref) => (
  <OverlayClose
    ref={ref}
    data-autofocus=""
    className={cn(buttonVariants({ variant: "outline" }), className)}
    {...props}
  />
));
AlertDialogCancel.displayName = "AlertDialogCancel";

export {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
};
