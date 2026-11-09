import * as React from "react";

import { cn } from "@/lib/utils";

/** Headline number tile used across the redesigned dashboards. */
export function StatTile({
  icon,
  label,
  value,
  footer,
  className,
}: {
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={label}
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-2xl border border-line-soft bg-white px-5 py-4",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-ink-2">{label}</h2>
        {icon ? (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary [&_svg]:size-[19px]">
            {icon}
          </span>
        ) : null}
      </div>
      <div className="truncate font-display text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink">
        {value}
      </div>
      {footer ? <div className="text-[13px] text-ink-2">{footer}</div> : null}
    </section>
  );
}
