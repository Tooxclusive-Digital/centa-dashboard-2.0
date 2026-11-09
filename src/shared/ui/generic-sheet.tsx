"use client";

import React, { ReactNode } from "react";
import {
  Sheet as ShadcnSheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/shared/ui/sheet";

export interface GenericSheetProps {
  /** The button or element that opens the sheet */
  trigger: ReactNode;
  /** Title displayed in the sheet header */
  title: string | ReactNode;
  /** Optional description under the title */
  description?: string;
  /** Main content of the sheet (form, details, etc.) */
  children: ReactNode;
  /** Optional footer actions (buttons, etc.) */
  footer?: ReactNode;
  /** Sheet position (e.g. "right", "left", "top", "bottom") */
  position?: "top" | "right" | "bottom" | "left";
  /** Sheet size (per shadcn defaults: "xs", "sm", "md", "lg", "xl") */
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  open?: boolean;
  /** Callback fired when sheet open state changes */
  onOpenChange?: (open: boolean) => void;
}

/**
 * A reusable side sheet: full width on phones, 560px from 640px up.
 */
export default function GenericSheet({
  trigger,
  title,
  description,
  children,
  footer,
  open,
  onOpenChange,
}: GenericSheetProps) {
  return (
    <ShadcnSheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>

      <SheetContent className="flex w-full max-w-full flex-col overflow-auto bg-white sm:w-[560px] sm:max-w-[560px]">
        <SheetHeader className="pr-8">
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>

        <div className="flex-1 overflow-y-auto">{children}</div>

        {footer && (
          <SheetFooter className="border-t border-line-soft pt-4">{footer}</SheetFooter>
        )}
      </SheetContent>
    </ShadcnSheet>
  );
}
