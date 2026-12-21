import * as React from "react";

import { cn } from "@/lib/utils";
import { CheckIcon } from "@/shared/ui/icons";

/** How far through a few steps someone has got. `current` past the last step means finished. */
export function Stepper({ steps, current, label }: { steps: readonly string[]; current: number; label: string }) {
  return (
    <ol aria-label={label} className="flex w-full max-w-[640px] items-center">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <React.Fragment key={step}>
            <li
              aria-current={active ? "step" : undefined}
              className="flex shrink-0 items-center gap-2"
            >
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-full text-[13px] font-semibold tabular-nums",
                  done && "bg-primary text-white",
                  active && "bg-primary-soft text-primary ring-2 ring-primary",
                  !done && !active && "bg-fill text-ink-3",
                )}
              >
                {done ? <CheckIcon className="size-4" strokeWidth={2.5} /> : index + 1}
              </span>
              <span
                className={cn(
                  "text-sm max-sm:sr-only",
                  active ? "font-semibold text-ink" : done ? "font-medium text-ink-2" : "text-ink-3",
                )}
              >
                {step}
              </span>
            </li>
            {index < steps.length - 1 ? (
              <li
                aria-hidden="true"
                className={cn("mx-2.5 h-0.5 flex-1 rounded-full", done ? "bg-primary" : "bg-fill")}
              />
            ) : null}
          </React.Fragment>
        );
      })}
    </ol>
  );
}
