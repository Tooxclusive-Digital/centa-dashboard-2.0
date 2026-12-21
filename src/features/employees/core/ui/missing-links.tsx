import Link from "next/link";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";

import { gapLinks, type EmployeeGap } from "../missing-details";

/** What someone's record is missing, each a link to where it's added. */
export function MissingLinks({
  employeeId,
  name,
  missing,
}: {
  employeeId: string;
  name: string;
  missing: readonly EmployeeGap[];
}) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {gapLinks(employeeId, missing).map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-label={`Add ${label} for ${name}`}
          className={cn(
            "inline-flex min-h-7 items-center rounded-full bg-warning-soft px-2.5 py-1 text-[12.5px] font-semibold text-warning-ink no-underline hover:underline",
            focusRing,
          )}
        >
          {label}
        </Link>
      ))}
    </span>
  );
}
