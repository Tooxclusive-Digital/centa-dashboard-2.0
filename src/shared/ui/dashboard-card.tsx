import * as React from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";

/** White 20px-radius card used across the dashboard home. */
export function DashboardCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const id = React.useId();
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "flex min-w-0 flex-col gap-5 rounded-[20px] border border-line-soft bg-white px-[22px] py-[22px] sm:px-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id={id} className="text-base font-semibold text-ink">
            {title}
          </h2>
          {description ? (
            <p className="text-[13px] text-ink-3">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function CardLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-sm text-sm font-semibold text-primary underline-offset-[3px] hover:text-primary-hover hover:underline",
        focusRing,
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-lg bg-[#EEF1F3]", className)}
    />
  );
}

/** Big number + caption, e.g. "₦18.4m / October 2026". */
export function Figure({
  value,
  label,
  muted = false,
  divided = false,
  size = "lg",
  className,
}: {
  value: string;
  label: string;
  muted?: boolean;
  divided?: boolean;
  size?: "lg" | "sm";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1",
        divided && "border-l border-[#EDF0F2] pl-6",
        className,
      )}
    >
      <span
        className={cn(
          size === "lg"
            ? "font-display text-[32px] leading-none tracking-[-0.02em]"
            : "text-xl leading-[1.2]",
          "font-semibold",
          muted ? "text-ink-2" : "text-ink",
        )}
      >
        {value}
      </span>
      <span className="text-[13px] text-ink-3">{label}</span>
    </div>
  );
}

/** Dark tooltip body shared by the home charts. */
export function ChartTooltipBox({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: string }[];
}) {
  return (
    <div className="flex min-w-[150px] flex-col gap-1 rounded-[10px] bg-ink px-3 py-2.5 text-xs text-white shadow-[0_8px_20px_rgba(20,33,43,0.2)]">
      <span className="font-semibold">{title}</span>
      {rows.map((r) => (
        <span key={r.label} className="flex justify-between gap-4">
          <span className="text-[#C9D2DA]">{r.label}</span>
          <span className="font-semibold">{r.value}</span>
        </span>
      ))}
    </div>
  );
}

export function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-ink-3">{children}</p>;
}
