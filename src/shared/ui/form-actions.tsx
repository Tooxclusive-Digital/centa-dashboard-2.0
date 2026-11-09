import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * The save bar for a full-page form: spans the page, buttons on the left
 * (primary first), and stays in view while the form scrolls.
 *
 * Put it last, as a direct child of the page (not inside a card or a
 * max-width wrapper), and point submit buttons at the form with `form={id}`.
 * In the employee portal it sits above the phone tab bar via
 * --form-actions-bottom, set in EssShell.
 */
export function FormActions({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "sticky bottom-[var(--form-actions-bottom,0px)] z-30 -mx-4 -mb-12 mt-auto border-t border-line-soft bg-white/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2.5">{children}</div>
    </div>
  );
}
