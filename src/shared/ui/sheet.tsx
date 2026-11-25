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
 * A panel from a screen edge. Side sheets float a little in from the edge,
 * like the org chart's person panel; bottom sheets sit on the edge, phone
 * style. Set the width with a `w-[…]` class.
 */
const Sheet = OverlayRoot;
const SheetTrigger = OverlayTrigger;
const SheetClose = OverlayClose;

const SIDES = {
  right: "inset-y-2 right-2 w-[min(24rem,calc(100vw-1rem))] rounded-[20px] sm:inset-y-3 sm:right-3",
  left: "inset-y-2 left-2 w-[min(24rem,calc(100vw-1rem))] rounded-[20px] sm:inset-y-3 sm:left-3",
  top: "inset-x-2 top-2 max-h-[85dvh] rounded-[20px] sm:inset-x-3 sm:top-3",
  bottom: "inset-x-0 bottom-0 max-h-[90dvh] rounded-t-[24px]",
} as const;

type SheetContentProps = Omit<React.HTMLAttributes<HTMLDivElement>, "role"> & { side?: keyof typeof SIDES };

const SheetContent = React.forwardRef<HTMLDivElement, SheetContentProps>(
  ({ side = "right", className, children, ...props }, ref) => (
    <OverlayContent
      ref={ref}
      variant={`sheet-${side}`}
      className={cn(
        "fixed flex flex-col gap-4 overflow-y-auto overscroll-contain border border-line-soft bg-white p-6 text-ink shadow-[0_18px_44px_rgba(20,33,43,0.16)]",
        SIDES[side],
        className,
      )}
      {...props}
    >
      {children}
      <OverlayCloseButton />
    </OverlayContent>
  ),
);
SheetContent.displayName = "SheetContent";

const SheetHeader = OverlayHeader;
const SheetFooter = OverlayFooter;

const SheetTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => <OverlayTitle ref={ref} className={cn(titleClass, className)} {...props} />,
);
SheetTitle.displayName = "SheetTitle";

const SheetDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <OverlayDescription ref={ref} className={cn(descriptionClass, className)} {...props} />
  ),
);
SheetDescription.displayName = "SheetDescription";

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};
