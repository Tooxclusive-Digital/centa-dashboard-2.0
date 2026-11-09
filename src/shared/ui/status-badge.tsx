import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Tinted status pill with a leading dot (2026 redesign). Same statuses as before. */
const squareBadgeVariants = cva(
  "inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12.5px] font-semibold capitalize",
  {
    variants: {
      status: {
        // success
        active: "bg-success-soft text-success-ink",
        closed: "bg-success-soft text-success-ink",
        submitted: "bg-success-soft text-success-ink",
        completed: "bg-success-soft text-success-ink",
        approved: "bg-success-soft text-success-ink",
        paid: "bg-success-soft text-success-ink",
        signed: "bg-success-soft text-success-ink",
        resolved: "bg-success-soft text-success-ink",
        available: "bg-success-soft text-success-ink",

        // working / pending
        in_progress: "bg-warning-soft text-warning-ink",
        pending_approval: "bg-warning-soft text-warning-ink",
        pending: "bg-warning-soft text-warning-ink",
        requested: "bg-warning-soft text-warning-ink",
        "under review": "bg-warning-soft text-warning-ink",
        maintenance: "bg-warning-soft text-warning-ink",
        open: "bg-warning-soft text-warning-ink",
        ongoing: "bg-warning-soft text-warning-ink",
        "in-progress": "bg-warning-soft text-warning-ink",

        // info
        upcoming: "bg-primary-soft text-primary",
        sent: "bg-primary-soft text-primary",
        assigned: "bg-primary-soft text-primary",
        published: "bg-primary-soft text-primary",
        all: "bg-primary-soft text-primary",

        // problem
        overdue: "bg-danger-soft text-danger-ink",
        rejected: "bg-danger-soft text-danger-ink",
        lost: "bg-danger-soft text-danger-ink",

        // neutral
        archived: "bg-[#F1F3F5] text-ink-2",
        retired: "bg-[#F1F3F5] text-ink-2",
        draft: "bg-[#F1F3F5] text-ink-2",
        not_started: "bg-[#F1F3F5] text-ink-2",
        cancelled: "bg-[#F1F3F5] text-ink-2",
        scheduled: "bg-primary-soft text-primary",
        not_submitted: "bg-[#F1F3F5] text-ink-2",
      },
    },
    defaultVariants: {
      status: "not_started",
    },
  },
);

export interface StatusBadgeProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof squareBadgeVariants> {}

export function StatusBadge({ status, className, ...props }: StatusBadgeProps) {
  const label = status?.replace(/[_-]/g, " ") ?? "unknown";

  return (
    <div className={cn(squareBadgeVariants({ status }), className)} {...props}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {label}
    </div>
  );
}
