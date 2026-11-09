"use client";

import { cn } from "@/lib/utils";

import { focusRing } from "./focus-ring";

export type FilterPill<T extends string> = { value: T; label: string; count?: number };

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
            className={cn(
              "flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors",
              active
                ? "border-primary bg-primary text-white"
                : "border-line-soft bg-white text-ink-2 hover:border-line hover:text-ink",
              focusRing,
            )}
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
