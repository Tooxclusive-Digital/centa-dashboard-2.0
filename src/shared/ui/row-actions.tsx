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
import { OverlaySlotContext, type OverlaySlot } from "@/shared/ui/overlay/overlay";
import { isPersonProfileHref } from "@/shared/utils/person-href";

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
         * A component holding a Dialog, Sheet or AlertDialog (DeleteIconDialog,
         * HolidayModal…). Its trigger isn't drawn; choosing this item opens
         * the dialog.
         */
        host: React.ReactNode;
        /** Which dialog inside `host` opens, if it has several (default first). */
        hostTrigger?: number;
        onSelect?: never;
        href?: never;
      }
  );

/**
 * The "⋯" menu for a table row: one icon + label per action.
 * The first enabled, non-destructive action also becomes the row-click
 * action (see TableRow in ./table), unless it's a person's profile and
 * there's another to choose: the row is about the record, not the person.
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
  // Each hosted dialog's opener, by action label, in mount order. Filled
  // by the dialogs' effects and read in event handlers, never in render.
  const [openers] = React.useState(() => new Map<string, (() => void)[]>());
  // An action picked from the menu, run once the menu has closed.
  const pendingHost = React.useRef<number | null>(null);

  const items = actions.filter(Boolean) as RowAction[];
  const hostKeys = items.filter((a) => a.host !== undefined).map((a) => a.label).join("\n");
  // One slot per hosted action, stable while the actions are the same.
  const slots = React.useMemo(() => {
    const byLabel = new Map<string, OverlaySlot>();
    for (const key of hostKeys ? hostKeys.split("\n") : []) {
      byLabel.set(key, {
        register: (open) => {
          openers.set(key, [...(openers.get(key) ?? []), open]);
          return () => openers.set(key, (openers.get(key) ?? []).filter((fn) => fn !== open));
        },
      });
    }
    return byLabel;
  }, [hostKeys, openers]);

  if (items.length === 0) return null;

  /** Runs an action, with focus on ⋯ so a dialog it opens returns there. */
  const perform = (action: RowAction) => {
    triggerRef.current?.focus({ preventScroll: true });
    if (action.onSelect) action.onSelect();
    else openers.get(action.label)?.[action.hostTrigger ?? 0]?.();
  };

  const run = (action: RowAction, index: number, fromMenu = false) => {
    if (action.disabled) return;
    if (action.href) {
      if (action.external) {
        window.open(action.href, "_blank", "noopener,noreferrer");
      } else {
        router.push(action.href);
      }
    } else if (fromMenu) {
      // The menu takes focus back as it finishes closing, which disturbed
      // any dialog opened before then. So menu picks run once it has closed
      // (onCloseAutoFocus below).
      pendingHost.current = index;
    } else {
      perform(action);
    }
  };

  // The row is about the record, so "View employee" is only the row click
  // when there's nothing else to open.
  const canBePrimary = (a: (typeof items)[number]) =>
    !a.destructive && !a.disabled && !a.skipRowClick;
  const recordIndex = items.findIndex(
    (a) => canBePrimary(a) && !isPersonProfileHref(a.href),
  );
  const primaryIndex = recordIndex >= 0 ? recordIndex : items.findIndex(canBePrimary);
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
            "flex size-9 cursor-pointer items-center justify-center rounded-[10px] text-ink-3 transition-colors hover:bg-fill hover:text-ink data-[state=open]:bg-fill data-[state=open]:text-ink",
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
            perform(items[index]);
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
                  <DropdownMenuSeparator className="mx-1 my-1 bg-fill" />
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

      {/* The dialogs themselves. Their triggers aren't drawn and the
          dialogs render into <body>, so nothing here shows. */}
      {items.some((a) => a.host !== undefined) ? (
        <div hidden>
          {items.map((action) =>
            action.host !== undefined ? (
              <OverlaySlotContext.Provider key={action.label} value={slots.get(action.label) ?? null}>
                {action.host}
              </OverlaySlotContext.Provider>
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
