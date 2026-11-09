import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/** Tinted pill with a leading dot, matching StatusBadge. */
const attendanceStatusVariants = cva(
  "inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[12.5px] font-semibold capitalize",
  {
    variants: {
      status: {
        present: "bg-success-soft text-success-ink",
        late: "bg-warning-soft text-warning-ink",
        absent: "bg-danger-soft text-danger-ink",
        weekend: "bg-[#F1F3F5] text-ink-2",
        holiday: "bg-primary-soft text-primary",
        on_leave: "bg-primary-soft text-primary",
        day_off: "bg-[#F1F3F5] text-ink-2",
      },
    },
    defaultVariants: {
      status: "weekend",
    },
  },
);

export type AttendanceStatus =
  | "present"
  | "late"
  | "absent"
  | "weekend"
  | "holiday"
  | "on_leave"
  | "day_off";

export interface AttendanceStatusBadgeProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof attendanceStatusVariants> {
  status: AttendanceStatus;
}

export function AttendanceStatusBadge({
  className,
  status,
  ...props
}: AttendanceStatusBadgeProps) {
  return (
    <div
      className={cn(attendanceStatusVariants({ status }), className)}
      {...props}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status === "day_off" ? "day off" : status.replace("_", " ")}
    </div>
  );
}
