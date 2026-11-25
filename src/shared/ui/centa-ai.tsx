"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";

/**
 * Centa AI's look: a teal orb with a sparkle, a gradient hairline from teal to
 * coral, and a shimmer while it writes. Use these instead of styling AI
 * actions by hand, so every Centa AI moment looks the same.
 */

const SPARKLE =
  "M10 5C10.7 9.4 13.6 12.3 18 13C13.6 13.7 10.7 16.6 10 21C9.3 16.6 6.4 13.7 2 13C6.4 12.3 9.3 9.4 10 5Z";
const SPARKLE_SMALL =
  "M18.5 2C18.8 4 19.9 5.2 22 5.5C19.9 5.8 18.8 7 18.5 9C18.2 7 17.1 5.8 15 5.5C17.1 5.2 18.2 4 18.5 2Z";

const MARK_SIZES = {
  sm: { box: "size-5", icon: "size-3", ring: "-inset-[2px]" },
  md: { box: "size-6", icon: "size-3.5", ring: "-inset-[2.5px]" },
  lg: { box: "size-8", icon: "size-[18px]", ring: "-inset-[3px]" },
} as const;

/** The Centa AI orb. Spins a gradient ring while `thinking`. */
export function CentaAIMark({
  thinking = false,
  size = "md",
  className,
}: {
  thinking?: boolean;
  size?: keyof typeof MARK_SIZES;
  className?: string;
}) {
  const s = MARK_SIZES[size];
  return (
    <span aria-hidden className={cn("relative inline-flex shrink-0", s.box, className)}>
      {thinking ? (
        <span
          className={cn(
            "absolute rounded-full bg-[conic-gradient(from_0deg,#00809A,#5B4FB5,#F2546B,#00809A)] motion-safe:animate-spin [animation-duration:1.4s]",
            s.ring,
          )}
        />
      ) : null}
      <span
        className={cn(
          "relative inline-flex size-full items-center justify-center rounded-full",
          "bg-[radial-gradient(120%_120%_at_30%_20%,#1FA3B3_0%,#00626F_55%,#0D3B41_100%)]",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_1px_2px_rgba(13,59,65,0.25)]",
          thinking && "ring-2 ring-white",
        )}
      >
        <svg viewBox="0 0 24 24" className={cn(s.icon, thinking && "motion-safe:animate-pulse")}>
          <path d={SPARKLE} fill="#fff" />
          <path d={SPARKLE_SMALL} fill="#FFB3BE" />
        </svg>
      </span>
    </span>
  );
}

type CentaAIButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  isLoading?: boolean;
  /** What it does, e.g. "Write with Centa AI". */
  label?: string;
  loadingLabel?: string;
};

/** The one way to ask Centa AI for something. */
export function CentaAIButton({
  isLoading = false,
  label = "Suggest with Centa AI",
  loadingLabel = "Centa AI is writing…",
  disabled,
  className,
  type = "button",
  ...props
}: CentaAIButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-transparent pl-1.5 pr-4 text-[13px] font-semibold text-ink",
        "[background:linear-gradient(#fff,#fff)_padding-box,linear-gradient(110deg,#00809A,#5B4FB5_55%,#F2546B)_border-box]",
        "shadow-[0_1px_2px_rgba(13,59,65,0.08)] transition-[box-shadow,transform] duration-200",
        "hover:shadow-[0_8px_20px_-8px_rgba(0,98,111,0.5)] active:translate-y-px",
        "disabled:cursor-not-allowed disabled:active:translate-y-0",
        !isLoading && "disabled:opacity-55 disabled:hover:shadow-[0_1px_2px_rgba(13,59,65,0.08)]",
        focusRing,
        className,
      )}
      {...props}
    >
      <CentaAIMark thinking={isLoading} />
      <span className={cn("whitespace-nowrap", isLoading && "centa-ai-shimmer")}>
        {isLoading ? loadingLabel : label}
      </span>
    </button>
  );
}

/** A Centa AI result shown beside the field it's for. `action` is usually a "Use this" button. */
export function CentaAISuggestion({
  title = "Centa AI suggestion",
  action,
  children,
  className,
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl p-px [background:linear-gradient(120deg,rgba(0,128,154,0.55),rgba(91,79,181,0.35)_55%,rgba(242,84,107,0.5))]",
        className,
      )}
    >
      <div className="rounded-[15px] bg-[linear-gradient(180deg,#F3FAFB_0%,#FFFFFF_65%)] px-4 py-3.5">
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
            <CentaAIMark size="sm" />
            {title}
          </span>
          {action}
        </div>
        <div className="text-sm leading-relaxed text-ink-2">{children}</div>
      </div>
    </div>
  );
}

/** Small text button for applying a suggestion. */
export function CentaAIUseButton({
  children = "Use this",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "shrink-0 rounded-full bg-primary-soft px-3 py-1 text-[12.5px] font-semibold text-primary transition-colors hover:bg-primary-soft",
        focusRing,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
