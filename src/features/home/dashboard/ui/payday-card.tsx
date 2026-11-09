import { differenceInCalendarDays, format } from "date-fns";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { BrandRing } from "@/shared/ui/brand-ring";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";
import { ArrowRightIcon } from "@/shared/ui/icons";

import { toDate } from "../model/format";

function countdown(days: number) {
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `${days} days to go`;
}

/** Deep-teal "Next payday" card with a countdown. */
export function PaydayCard({
  nextPayDate,
  loading,
  canManagePayroll,
}: {
  nextPayDate?: string | null;
  loading: boolean;
  canManagePayroll: boolean;
}) {
  const date = toDate(nextPayDate);
  const days = date ? differenceInCalendarDays(date, new Date()) : null;

  return (
    <section
      aria-label="Next payday"
      className="relative flex min-h-[200px] min-w-0 flex-[1.35_1_420px] flex-col justify-between gap-6 overflow-hidden rounded-[20px] bg-panel px-7 py-[26px] text-[#F4F1EA] max-sm:min-h-0 max-sm:basis-full max-sm:p-5"
    >
      <BrandRing className="-bottom-[150px] -right-24 size-80 max-sm:-bottom-[110px] max-sm:-right-20 max-sm:size-[220px]" />

      <div className="relative flex flex-col gap-2.5">
        <span className="text-sm font-medium text-panel-ink">Next payday</span>
        {loading ? (
          <span className="h-10 w-64 animate-pulse rounded-lg bg-white/10" />
        ) : date ? (
          <>
            <span className="font-display text-[28px] font-semibold leading-[1.05] tracking-[-0.025em] text-cream sm:text-[38px]">
              {format(date, "EEEE, d MMMM")}
            </span>
            {days !== null && days >= 0 ? (
              <span className="self-start rounded-full bg-white/12 px-3 py-1.5 text-[13px] font-semibold text-cream">
                {countdown(days)}
              </span>
            ) : null}
          </>
        ) : (
          <span className="font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-cream">
            No pay schedule yet
          </span>
        )}
      </div>

      {canManagePayroll ? (
        <Link
          href="/dashboard/payroll/settings/pay-schedules"
          className={cn(
            "relative inline-flex min-h-8 items-center gap-1.5 self-start border-b border-cream/35 text-sm font-semibold text-cream no-underline hover:border-cream hover:text-cream",
            focusRingOnPanel,
          )}
        >
          {date ? "View pay schedule" : "Set up a pay schedule"}
          <ArrowRightIcon className="size-4" strokeWidth={2} />
        </Link>
      ) : null}
    </section>
  );
}
