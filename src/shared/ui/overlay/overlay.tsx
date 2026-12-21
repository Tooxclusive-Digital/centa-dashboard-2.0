"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Slot } from "@radix-ui/react-slot";

import { cn } from "@/lib/utils";

import { pushOverlay, removeOverlay, type OverlayEntry } from "./overlay-stack";

/**
 * Centa's own dialog and sheet building blocks. Dialog, Sheet and
 * AlertDialog (src/shared/ui) are styled layers over these.
 *
 * - Open state is controlled (`open` + `onOpenChange`) or internal.
 * - Content renders into <body>; the rest of the page goes inert while open.
 * - It closes with Escape, the backdrop (unless an alert) or a Close part.
 * - It stays on screen through its closing animation, showing what it last
 *   showed, so callers can clear their data as soon as it closes.
 */

/**
 * Lets something outside open the overlays mounted inside it, with no
 * visible trigger. RowActions gives each menu item one: the dialog inside
 * registers its opener, and its Trigger renders nothing. Openers are kept
 * in mount order.
 */
export type OverlaySlot = { register: (open: () => void) => () => void };
export const OverlaySlotContext = React.createContext<OverlaySlot | null>(null);

type OverlayState = {
  hosted: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  titleId: string;
  descriptionId: string;
  hasDescription: boolean;
  setHasDescription: (has: boolean) => void;
};

const OverlayContext = React.createContext<OverlayState | null>(null);

function useOverlay(part: string) {
  const state = React.useContext(OverlayContext);
  if (!state) throw new Error(`${part} must be inside its Dialog, Sheet or AlertDialog`);
  return state;
}

export type OverlayRootProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
};

export function OverlayRoot({ open: openProp, defaultOpen = false, onOpenChange, children }: OverlayRootProps) {
  const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
  const controlled = openProp !== undefined;
  const open = controlled ? openProp : ownOpen;

  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!controlled) setOwnOpen(next);
      onOpenChange?.(next);
    },
    [controlled, onOpenChange],
  );

  const id = React.useId();
  const [hasDescription, setHasDescription] = React.useState(false);

  // Hosted in a slot: hand it a way to open this overlay.
  const slot = React.useContext(OverlaySlotContext);
  const setOpenRef = React.useRef(setOpen);
  React.useLayoutEffect(() => {
    setOpenRef.current = setOpen;
  });
  React.useEffect(() => slot?.register(() => setOpenRef.current(true)), [slot]);

  const value = React.useMemo(
    () => ({
      hosted: slot !== null,
      open,
      setOpen,
      titleId: `${id}-title`,
      descriptionId: `${id}-description`,
      hasDescription,
      setHasDescription,
    }),
    [slot, open, setOpen, id, hasDescription],
  );

  // Overlays nested inside this one aren't the slot's.
  return (
    <OverlaySlotContext.Provider value={null}>
      <OverlayContext.Provider value={value}>{children}</OverlayContext.Provider>
    </OverlaySlotContext.Provider>
  );
}

type ButtonPartProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { asChild?: boolean };

/**
 * Opens the overlay. `asChild` puts the behaviour on your own element.
 * Renders nothing when the overlay is opened from a slot instead.
 */
export const OverlayTrigger = React.forwardRef<HTMLButtonElement, ButtonPartProps>(
  ({ asChild, onClick, ...props }, ref) => {
    const { hosted, open, setOpen } = useOverlay("Trigger");
    if (hosted) return null;
    const Component = asChild ? Slot : "button";
    return (
      <Component
        ref={ref}
        type={asChild ? undefined : "button"}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-state={open ? "open" : "closed"}
        onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          if (!event.defaultPrevented) setOpen(true);
        }}
        {...props}
      />
    );
  },
);
OverlayTrigger.displayName = "OverlayTrigger";

/** Closes the overlay after its own click handler, unless that prevents it. */
export const OverlayClose = React.forwardRef<HTMLButtonElement, ButtonPartProps>(
  ({ asChild, onClick, ...props }, ref) => {
    const { setOpen } = useOverlay("Close");
    const Component = asChild ? Slot : "button";
    return (
      <Component
        ref={ref}
        type={asChild ? undefined : "button"}
        onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          if (!event.defaultPrevented) setOpen(false);
        }}
        {...props}
      />
    );
  },
);
OverlayClose.displayName = "OverlayClose";

export const OverlayTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  (props, ref) => {
    const { titleId } = useOverlay("Title");
    return <h2 ref={ref} id={titleId} {...props} />;
  },
);
OverlayTitle.displayName = "OverlayTitle";

export const OverlayDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  (props, ref) => {
    const { descriptionId, setHasDescription } = useOverlay("Description");
    React.useEffect(() => {
      setHasDescription(true);
      return () => setHasDescription(false);
    }, [setHasDescription]);
    return <p ref={ref} id={descriptionId} {...props} />;
  },
);
OverlayDescription.displayName = "OverlayDescription";

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const noSubscription = () => () => {};
const inBrowser = () => true;
const onServer = () => false;

/** Longest closing animation, so a missed animationend can't leave it stuck. */
const CLOSE_FALLBACK_MS = 400;

export type OverlayContentProps = Omit<React.HTMLAttributes<HTMLDivElement>, "role"> & {
  /** `alertdialog` asks for a decision: no closing from the backdrop. */
  role?: "dialog" | "alertdialog";
  /** Which animation and layout the panel uses (see globals.css). */
  variant: string;
  closeOnBackdrop?: boolean;
  backdropClassName?: string;
};

export const OverlayContent = React.forwardRef<HTMLDivElement, OverlayContentProps>(
  (
    {
      role = "dialog",
      variant,
      closeOnBackdrop = true,
      backdropClassName,
      className,
      children,
      onAnimationEnd,
      ...props
    },
    forwardedRef,
  ) => {
    const { open, setOpen, titleId, descriptionId, hasDescription } = useOverlay("Content");

    // Portals need the browser; render nothing on the server. In the browser
    // it's there from the first render, so one overlay can follow another
    // without the page showing between them.
    const mounted = React.useSyncExternalStore(noSubscription, inBrowser, onServer);

    // Stay on screen through the closing animation. Worked out during render
    // so it never unmounts for a frame between "closed" and "closing".
    const [closing, setClosing] = React.useState(false);
    const [wasOpen, setWasOpen] = React.useState(open);
    if (open !== wasOpen) {
      setWasOpen(open);
      setClosing(!open && !prefersReducedMotion());
    }
    React.useEffect(() => {
      if (!closing) return;
      const timer = window.setTimeout(() => setClosing(false), CLOSE_FALLBACK_MS);
      return () => window.clearTimeout(timer);
    }, [closing]);

    // While closing, show what it last showed: callers may have cleared it.
    const [lastOpenChildren, setLastOpenChildren] = React.useState(children);
    if (open && children !== lastOpenChildren) setLastOpenChildren(children);

    // The latest setOpen, without re-registering the overlay when a caller
    // passes a new onOpenChange each render.
    const setOpenRef = React.useRef(setOpen);
    React.useLayoutEffect(() => {
      setOpenRef.current = setOpen;
    });

    const rootRef = React.useRef<HTMLDivElement>(null);
    const panelRef = React.useRef<HTMLDivElement | null>(null);
    const setPanel = React.useCallback(
      (node: HTMLDivElement | null) => {
        panelRef.current = node;
        if (typeof forwardedRef === "function") forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );

    // Modal while open: register, take focus, give it back on close.
    React.useLayoutEffect(() => {
      if (!open || !mounted || !rootRef.current || !panelRef.current) return;
      const panel = panelRef.current;
      const entry: OverlayEntry = {
        root: rootRef.current,
        panel,
        dismiss: () => setOpenRef.current(false),
        closeOnEscape: true,
        returnFocus: document.activeElement instanceof HTMLElement ? document.activeElement : null,
      };
      pushOverlay(entry);
      // autoFocus or data-autofocus inside wins; otherwise the panel itself,
      // so phones don't pop the keyboard up on open.
      if (!panel.contains(document.activeElement)) {
        const preferred = panel.querySelector<HTMLElement>("[data-autofocus], [autofocus]");
        (preferred ?? panel).focus({ preventScroll: true });
      }
      return () => removeOverlay(entry);
    }, [open, mounted]);

    // A press that starts and ends on the backdrop closes it; dragging a
    // text selection out of a field and letting go there doesn't.
    const pressStartedOnBackdrop = React.useRef(false);

    if (!mounted || (!open && !closing)) return null;

    const state = open ? "open" : "closed";
    return createPortal(
      <div ref={rootRef} data-overlay-root="" className="fixed inset-0 z-50">
        <div
          aria-hidden="true"
          data-overlay-backdrop=""
          data-state={state}
          className={cn("absolute inset-0 bg-ink/40", state === "closed" && "pointer-events-none", backdropClassName)}
          onPointerDown={(event) => {
            pressStartedOnBackdrop.current = event.target === event.currentTarget;
          }}
          onClick={(event) => {
            if (closeOnBackdrop && pressStartedOnBackdrop.current && event.target === event.currentTarget) setOpen(false);
            pressStartedOnBackdrop.current = false;
          }}
        />
        <div
          ref={setPanel}
          role={role}
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={hasDescription ? descriptionId : undefined}
          tabIndex={-1}
          data-overlay-panel={variant}
          data-state={state}
          className={cn("outline-none", state === "closed" && "pointer-events-none", className)}
          {...props}
          onAnimationEnd={(event) => {
            if (closing && event.target === event.currentTarget) setClosing(false);
            onAnimationEnd?.(event);
          }}
        >
          {open ? children : lastOpenChildren}
        </div>
      </div>,
      document.body,
    );
  },
);
OverlayContent.displayName = "OverlayContent";
