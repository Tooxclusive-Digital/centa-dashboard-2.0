import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { SearchIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";

/*
 * Folders and files are two halves of one frame. Both are a title row, a
 * column row, then list rows, all at these heights, so the first folder and
 * the first file start on the same line.
 */
export const COLUMN_ROW = "h-11";
export const LIST_ROW = "h-[52px]";

/*
 * The files run down the page however many there are. What you need while
 * scrolling them stays put under the 56px top bar: the title row (64px), the
 * column row below it, and beside them the folders, which scroll on their own
 * once they're taller than the window.
 */
export const HEAD_STICKY = "sm:sticky sm:top-14 sm:z-20";
export const COLUMNS_STICKY = "sticky top-14 z-10 sm:top-[120px]";
/** The window less the top bar and the space under the page, so it never slides out of line at the end. */
export const FOLDERS_STICKY = "lg:sticky lg:top-14 lg:max-h-[max(320px,calc(100dvh-105px))]";
/** A soft shadow on a list's bottom edge while there's more below; the white cover scrolls with the last row. */
export const MORE_BELOW =
  "bg-[linear-gradient(to_top,white_40%,transparent),linear-gradient(to_top,rgb(20_33_43/0.12),transparent)] bg-no-repeat [background-attachment:local,scroll] [background-position:bottom] [background-size:100%_32px,100%_12px]";

/** The top of either half: its title, how many it holds, and its search. */
export function PaneHead({
  id,
  title,
  note,
  search,
  onSearch,
  searchLabel,
  searchClassName,
  controls,
  className,
}: {
  id: string;
  title: string;
  note?: string;
  search: string;
  onSearch: (value: string) => void;
  searchLabel: string;
  searchClassName: string;
  /** Sits after the search. On a phone both move under the title. */
  controls?: ReactNode;
  className?: string;
}): ReactNode {
  return (
    <div
      className={cn(
        "flex min-h-16 shrink-0 items-center justify-between gap-x-3 gap-y-2 border-b border-line-faint bg-white px-4",
        controls ? "flex-wrap py-3 sm:h-16 sm:flex-nowrap sm:py-0" : "h-16",
        className,
      )}
    >
      <div className="flex min-w-0 items-baseline gap-2">
        <h2 id={id} className="truncate text-base font-semibold text-ink" title={title}>
          {title}
        </h2>
        {note ? <span className="shrink-0 text-[13px] text-ink-3">{note}</span> : null}
      </div>
      <div className={cn("flex shrink-0 items-center gap-2", controls && "w-full sm:w-auto")}>
        {/* The input brings its own top margin for forms. */}
        <div className={cn("[&>div]:mt-0", searchClassName)}>
          <Input
            type="search"
            aria-label={searchLabel}
            placeholder={searchLabel}
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            leftIcon={<SearchIcon className="size-4 text-ink-3" />}
            className="h-9 pl-9 text-sm"
          />
        </div>
        {controls}
      </div>
    </div>
  );
}
