"use client";

import { useRouter } from "next/navigation";
import type { KeyboardEvent, ReactNode } from "react";

import { cn } from "@/lib/utils";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";
import { ArrowLeftIcon, ExitFullScreenIcon, FullScreenIcon } from "@/shared/ui/icons";
import { OverlayContent, OverlayRoot, OverlayTitle } from "@/shared/ui/overlay/overlay";

import { useFullScreen } from "./use-full-screen";
import css from "./stage.module.css";

export const barButton = cn(
  "flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl px-3 text-[13.5px] font-semibold text-cream/85 transition-colors hover:bg-white/10 hover:text-cream disabled:pointer-events-none disabled:opacity-40",
  focusRingOnPanel,
);

/** Leaving a lesson: to a page, or back to whatever opened it. */
export type StageExit = { label: string } & ({ href: string } | { onLeave: () => void });

/**
 * Where a lesson plays: over the whole window, so the slide is as big as it
 * can be. Escape or the button at the top goes back to the course.
 */
export function Stage({
  title,
  exit,
  tools,
  note,
  footer,
  onKeyDown,
  onEscape,
  children,
}: {
  title: ReactNode;
  exit: StageExit;
  /** Beside the full screen button. */
  tools?: ReactNode;
  /** A line above the slide, such as "This is a preview". */
  note?: ReactNode;
  footer?: ReactNode;
  onKeyDown?: (event: KeyboardEvent) => void;
  /** Something Escape closes before the lesson itself. */
  onEscape?: () => void;
  children: ReactNode;
}) {
  const router = useRouter();
  const screen = useFullScreen();
  const leave = () => {
    screen.leave();
    if ("href" in exit) router.push(exit.href);
    else exit.onLeave();
  };

  return (
    <OverlayRoot open onOpenChange={(open) => (open ? undefined : onEscape ? onEscape() : leave())}>
      <OverlayContent
        variant="stage"
        closeOnBackdrop={false}
        onKeyDown={onKeyDown}
        className="fixed inset-0 flex flex-col bg-[#0a1f23] text-cream"
      >
        <header className="flex shrink-0 items-center gap-2 px-2.5 py-2 sm:px-4">
          <button type="button" aria-label={exit.label} onClick={leave} className={cn(barButton, "shrink-0 bg-white/10 hover:bg-white/20")}>
            <ArrowLeftIcon className="size-[18px]" strokeWidth={2} />
            <span className="hidden sm:inline">{exit.label}</span>
          </button>
          <OverlayTitle className="ml-1.5 min-w-0 flex-1 truncate text-[14px] font-medium text-cream/85">{title}</OverlayTitle>
          {tools}
          {screen.available ? (
            <button
              type="button"
              aria-label={screen.on ? "Leave full screen" : "Full screen"}
              onClick={screen.toggle}
              className={cn(barButton, "hidden sm:flex")}
            >
              {screen.on ? <ExitFullScreenIcon className="size-[18px]" /> : <FullScreenIcon className="size-[18px]" />}
            </button>
          ) : null}
        </header>
        {note ? <div className="shrink-0 px-4 pb-2 text-center text-[13px] text-amber">{note}</div> : null}
        {children}
        {footer ? <footer className="shrink-0 px-4 pb-4 pt-3 sm:px-6">{footer}</footer> : null}
      </OverlayContent>
    </OverlayRoot>
  );
}

/** The slide in the middle, as large as the space allows. On a phone it fills the space and scrolls. */
export function StageSlide({ children }: { children: ReactNode }) {
  return (
    <div data-stage="" className={css.stage}>
      <div className={css.page}>{children}</div>
    </div>
  );
}
