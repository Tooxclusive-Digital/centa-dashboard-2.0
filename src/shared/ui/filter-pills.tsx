"use client";

import { cn } from "@/lib/utils";

import { focusRing } from "./focus-ring";

export type FilterPill<T extends string> = { value: T; label: string; count?: number };

/**
 * The one pill look for every filter and switcher in the dashboard: these
 * pills, and tabs (shared/ui/tabs), which draw the same way.
 */
export const PILL_BASE =
  "flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-semibold transition-colors";
export const PILL_IDLE = "border-line-soft bg-white text-ink-2 hover:border-line hover:text-ink";
export const PILL_ACTIVE = "border-primary bg-primary text-white";

/** Pill filters with counts, for the toolbar above a table. */
export function FilterPills<T extends string>({
  value,
  onChange,
  options,
  label = "Filter",
}: {
  value: T;
  onChange: (value: T) => void;
  options: FilterPill<T>[];
  label?: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(PILL_BASE, active ? PILL_ACTIVE : PILL_IDLE, focusRing)}
          >
            {option.label}
            {option.count !== undefined ? (
              <span className={cn("tabular-nums", active ? "text-white/80" : "text-ink-3")}>
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
