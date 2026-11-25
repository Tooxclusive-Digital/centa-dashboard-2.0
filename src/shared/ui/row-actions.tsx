"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { focusRing } from "@/shared/ui/focus-ring";
import { MoreHorizontalIcon, type IconComponent } from "@/shared/ui/icons";

type RowActionBase = {
  label: string;
  icon: IconComponent;
  /** Red styling, and never used as the row-click action. */
  destructive?: boolean;
  disabled?: boolean;
  /** Never use this as the row-click action (e.g. Approve/Reject). */
  skipRowClick?: boolean;
};

export type RowAction = RowActionBase &
  (
    | { onSelect: () => void; href?: never; host?: never; hostTrigger?: never }
    | { href: string; external?: boolean; onSelect?: never; host?: never; hostTrigger?: never }
    | {
        /**
         * A component that renders its own trigger button plus a dialog/sheet
         * (DeleteIconDialog, HolidayModal…). It stays mounted, visually
         * hidden; choosing this menu item clicks its trigger.
         */
        host: React.ReactNode;
        /** Which clickable element inside `host` opens it (default first). */
        hostTrigger?: number;
        onSelect?: never;
        href?: never;
      }
  );

const CLICKABLE = "button, a[href], [role='button']";

/**
 * The "⋯" menu for a table row: one icon + label per action.
 * The first enabled, non-destructive action also becomes the row-click
 * action (see TableRow in ./table).
 */
export function RowActions({
  actions,
  label = "Row actions",
  triggerClassName,
}: {
  /** Falsy entries are skipped, so `cond && {...}` works inline. */
  actions: (RowAction | false | null | undefined)[];
  label?: string;
  /** Overrides for the ⋯ button, e.g. when it sits on a dark panel. */
  triggerClassName?: string;
}) {
  const router = useRouter();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const hostsRef = React.useRef(new Map<number, HTMLDivElement>());
  // A hosted dialog picked from the menu, opened once the menu has closed.
  const pendingHost = React.useRef<number | null>(null);

  const items = actions.filter(Boolean) as RowAction[];

  // Hosted triggers are off-screen: keep them out of the tab order.
  React.useEffect(() => {
    hostsRef.current.forEach((el) => {
      el.querySelectorAll<HTMLElement>(CLICKABLE).forEach((node) => {
        node.tabIndex = -1;
      });
    });
  });

  if (items.length === 0) return null;


  const openHost = (action: RowAction, index: number) => {
    // Focus comes back to ⋯ when the dialog closes.
    triggerRef.current?.focus({ preventScroll: true });
    const host = hostsRef.current.get(index);
    const nodes = host?.querySelectorAll<HTMLElement>(CLICKABLE);
    nodes?.[action.hostTrigger ?? 0]?.click();
  };

  const run = (action: RowAction, index: number, fromMenu = false) => {
    if (action.disabled) return;
    if (action.onSelect) {
      action.onSelect();
    } else if (action.href) {
      if (action.external) {
        window.open(action.href, "_blank", "noopener,noreferrer");
      } else {
        router.push(action.href);
      }
    } else if (fromMenu) {
      // The menu takes focus back as it finishes closing, so the dialog
      // waits for that (onCloseAutoFocus below); a timer wasn't enough.
      pendingHost.current = index;
    } else {
      openHost(action, index);
    }
  };

  const primaryIndex = items.findIndex(
    (a) => !a.destructive && !a.disabled && !a.skipRowClick,
  );
  const firstDestructive = items.findIndex((a) => a.destructive);

  return (
    <div
      data-row-actions
      data-row-click-ignore
      className="flex items-center justify-end"
    >
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          ref={triggerRef}
          aria-label={label}
          className={cn(
            "flex size-9 cursor-pointer items-center justify-center rounded-[10px] text-ink-3 transition-colors hover:bg-[#EEF1F4] hover:text-ink data-[state=open]:bg-[#EEF1F4] data-[state=open]:text-ink",
            focusRing,
            triggerClassName,
          )}
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          sideOffset={4}
          className="min-w-[180px]"
          onCloseAutoFocus={(event) => {
            const index = pendingHost.current;
            if (index === null) return;
            pendingHost.current = null;
            event.preventDefault();
            openHost(items[index], index);
          }}
        >
          {items.map((action, index) => {
            const Icon = action.icon;
            const showSeparator = index === firstDestructive && index > 0;
            const content = (
              <>
                <Icon
                  className={cn(
                    "size-[18px]",
                    action.destructive ? "text-danger" : "text-ink-2",
                  )}
                />
                {action.label}
              </>
            );
            const itemClass = cn(
              action.destructive &&
                "text-danger focus:bg-danger-soft focus:text-danger-ink",
            );

            return (
              <React.Fragment key={action.label}>
                {showSeparator ? (
                  <DropdownMenuSeparator className="mx-1 my-1 bg-[#EEF1F3]" />
                ) : null}
                {action.href && !action.disabled ? (
                  <DropdownMenuItem asChild className={itemClass}>
                    <Link
                      href={action.href}
                      target={action.external ? "_blank" : undefined}
                      rel={action.external ? "noopener noreferrer" : undefined}
                    >
                      {content}
                    </Link>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    disabled={action.disabled}
                    className={itemClass}
                    onSelect={() => run(action, index, true)}
                  >
                    {content}
                  </DropdownMenuItem>
                )}
              </React.Fragment>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Dialog/sheet owners, off-screen. When a dialog closes it returns
          focus to its hidden trigger; send that focus back to the ⋯ button. */}
      {items.some((a) => a.host !== undefined) ? (
        <div
          aria-hidden="true"
          className="sr-only"
          onFocusCapture={(event) => {
            // Only the hidden triggers sit in this box. Focus inside an open
            // dialog reaches here too, because React events travel through
            // portals; pulling it out fought the dialog's focus trap until
            // the page froze ("Maximum call stack size exceeded").
            if (event.currentTarget.contains(event.target as Node)) {
              triggerRef.current?.focus();
            }
          }}
        >
          {items.map((action, index) =>
            action.host !== undefined ? (
              <div
                key={action.label}
                ref={(el) => {
                  if (el) hostsRef.current.set(index, el);
                  else hostsRef.current.delete(index);
                }}
              >
                {action.host}
              </div>
            ) : null,
          )}
        </div>
      ) : null}

      {/* Clicked by TableRow when the row itself is clicked. */}
      {primaryIndex >= 0 ? (
        <button
          type="button"
          hidden
          tabIndex={-1}
          data-row-primary
          onClick={() => run(items[primaryIndex], primaryIndex)}
        />
      ) : null}
    </div>
  );
}
