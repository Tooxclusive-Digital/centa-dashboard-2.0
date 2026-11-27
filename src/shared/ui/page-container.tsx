import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Redesigned page frame: grey canvas background, consistent gutters,
 * max content width, and vertical rhythm between page sections.
 * Use once per page (route-segment layouts already apply it for
 * migrated modules — see app/dashboard/{employees,company}/layout.tsx).
 */
export function PageContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col bg-canvas">
      <div
        className={cn(
          "flex w-full min-w-0 max-w-[1440px] flex-1 flex-col gap-6 px-4 pb-12 pt-4 sm:px-6 sm:pt-5 lg:px-8",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** White content card used for page sections on the canvas. */
export function SectionCard({
  children,
  className,
  as: Tag = "section",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "section" | "div";
}) {
  return (
    <Tag
      className={cn(
        "min-w-0 rounded-[20px] border border-line-soft bg-white p-5 sm:p-6",
        className,
      )}
    >
      {children}
    </Tag>
  );
}
