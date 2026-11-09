import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Soft, tinted status pill (2026 redesign). Same variants as before. */
const badgeVariants = cva(
  "inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12.5px] font-semibold capitalize transition-colors",
  {
    variants: {
      variant: {
        // attention
        pending: "bg-warning-soft text-warning-ink",
        ongoing: "bg-warning-soft text-warning-ink",

        // success
        paid: "bg-success-soft text-success-ink",
        approved: "bg-success-soft text-success-ink",

        // info
        completed: "bg-[#E3EEFF] text-[#1F4E9C]",

        // problem
        rejected: "bg-danger-soft text-danger-ink",

        // neutral
        outline: "border border-line-soft bg-[#F1F3F5] text-ink-2",
      },
    },
    defaultVariants: {
      variant: "pending",
    },
  },
);

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
