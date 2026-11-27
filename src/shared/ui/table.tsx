"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { isPersonProfileHref } from "@/shared/utils/person-href";

const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement>
>(({ className, ...props }, ref) => (
  <div className="relative w-full overflow-auto">
    <table
      ref={ref}
      className={cn("w-full caption-bottom text-sm", className)}
      {...props}
    />
  </div>
));
Table.displayName = "Table";

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn(
      "[&_tr]:border-b [&_tr]:border-line-faint bg-subtle ",
      "[&_tr:hover]:bg-transparent",
      // force header text + buttons to your color
      "[&_th]:text-ink-2",
      "[&_button]:text-ink-2",
      "[&_button:hover]:text-ink",
      "[&_button:hover]:bg-transparent",
      className,
    )}
    {...props}
  />
));
TableHeader.displayName = "TableHeader";

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("[&_tr:last-child]:border-0", className)}
    {...props}
  />
));
TableBody.displayName = "TableBody";

const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn(
      "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
      className,
    )}
    {...props}
  />
));
TableFooter.displayName = "TableFooter";

/** Elements inside a clickable row that keep their own click behaviour. */
export const ROW_CLICK_IGNORE =
  "a, button, input, select, textarea, label, summary, [role='checkbox'], [role='switch'], [role='combobox'], [role='menuitem'], [role='menu'], [data-row-click-ignore]";

/**
 * What clicking a row should activate: an in-app link to the record, else
 * the row's primary ⋯ action, else a link to the person it's about, else an
 * external link. A person's name in a review or request row links to their
 * profile, but the row is about the review, so that comes later. Null means
 * nothing to open.
 */
function findRowTarget(row: HTMLElement): HTMLElement | null {
  const links = Array.from(
    row.querySelectorAll<HTMLAnchorElement>("a[href]"),
  ).filter((a) => {
    const href = a.getAttribute("href") ?? "";
    return (
      !a.closest("[data-row-actions]") &&
      !a.hasAttribute("download") &&
      href !== "" &&
      href !== "#" &&
      !href.startsWith("mailto:") &&
      !href.startsWith("tel:")
    );
  });
  const inApp = links.filter((a) => a.target !== "_blank");
  return (
    inApp.find((a) => !isPersonProfileHref(a.getAttribute("href"))) ??
    row.querySelector<HTMLElement>("[data-row-primary]") ??
    inApp[0] ??
    links[0] ??
    null
  );
}

/**
 * Body rows are clickable automatically when they have something to open.
 * Pass your own `onClick` to take over completely.
 */
const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className, onClick, onKeyDown, ...props }, ref) => {
  const localRef = React.useRef<HTMLTableRowElement>(null);
  React.useImperativeHandle(ref, () => localRef.current as HTMLTableRowElement);
  const isCustom = Boolean(onClick);

  // Depends on what the cells rendered, so re-check after every render.
  React.useEffect(() => {
    const row = localRef.current;
    if (!row || isCustom || row.closest("thead, tfoot")) return;
    if (findRowTarget(row)) {
      row.setAttribute("data-row-clickable", "");
      row.tabIndex = 0;
    } else {
      row.removeAttribute("data-row-clickable");
      row.removeAttribute("tabindex");
    }
  });

  return (
    <tr
      ref={localRef}
      onClick={(e) => {
        if (onClick) {
          onClick(e);
          return;
        }
        const row = e.currentTarget;
        const target = e.target as HTMLElement;
        if (row.closest("thead, tfoot")) return;
        // Clicks in portaled dialogs/menus bubble here through React.
        if (!row.contains(target)) return;
        if (target.closest(ROW_CLICK_IGNORE)) return;
        if (window.getSelection()?.toString()) return;
        findRowTarget(row)?.click();
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (isCustom || e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          const rowTarget = findRowTarget(e.currentTarget);
          if (rowTarget) {
            e.preventDefault();
            rowTarget.click();
          }
        }
      }}
      className={cn(
        "border-b border-line-faint transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary/40 data-[row-clickable]:cursor-pointer data-[state=selected]:bg-primary-soft/50",
        className,
      )}
      {...props}
    />
  );
});
TableRow.displayName = "TableRow";

const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "h-11 px-4 text-left align-middle text-[13px] font-semibold text-ink-2 [&:has([role=checkbox])]:pr-0 [[role=checkbox]]:*:translate-y-0.5",
      className,
    )}
    {...props}
  />
));
TableHead.displayName = "TableHead";

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      "px-4 py-3 align-middle text-ink [&:has([role=checkbox])]:pr-0 [[role=checkbox]]:*:translate-y-0.5",
      className,
    )}
    {...props}
  />
));
TableCell.displayName = "TableCell";

const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn("mt-4 text-sm text-muted-foreground", className)}
    {...props}
  />
));
TableCaption.displayName = "TableCaption";

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};
