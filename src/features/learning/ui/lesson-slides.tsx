import { cn } from "@/lib/utils";

import type { RulePart } from "../api";

/** Lesson text: plain, with **words that matter** in bold. */
export function Bold({ children }: { children: string }) {
  return children.split("**").map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));
}

/** One company rule, with what the company wrote standing out. */
export function RuleLine({ parts, className }: { parts: RulePart[]; className?: string }) {
  return (
    <p className={cn("text-[16px] leading-[1.75] text-ink", className)}>
      {parts.map((part, i) =>
        "text" in part ? (
          part.text
        ) : part.value ? (
          <strong key={i} className="rounded-md bg-blue-soft px-1.5 py-0.5 font-semibold text-blue-ink">
            {part.value}
          </strong>
        ) : (
          <span
            key={i}
            className="rounded-md border border-dashed border-warning-ink/50 bg-warning-soft px-1.5 py-0.5 text-[14px] text-warning-ink"
          >
            not set yet
          </span>
        ),
      )}
    </p>
  );
}

export function RulesSlide({ lines, missing }: { lines: RulePart[][]; missing: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      {lines.map((parts, i) => (
        <RuleLine key={i} parts={parts} />
      ))}
      {missing ? (
        <p className="rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning-ink">
          Your company hasn’t filled in all of this yet. Ask your manager.
        </p>
      ) : null}
    </div>
  );
}
