import { format } from "date-fns";

import { cn } from "@/lib/utils";
import { BrandRing } from "@/shared/ui/brand-ring";
import { StatusBadge } from "@/shared/ui/status-badge";

import { formatDay } from "../../../_components/detail-row";
import { humanize } from "../../../_components/overview/types";
import {
  PANEL_CLASS,
  PanelBar,
  days,
  periodCountdown,
  periodTiming,
} from "@/shared/ui/panel-meter";
import { countAnswers, type ReviewDetail } from "./types";

/** Deep-teal summary: how much of the review is answered and how long is left. */
export function ReviewHero({ review }: { review: ReviewDetail }) {
  const { answered, total } = countAnswers(review.questions ?? {});
  const percent = total ? Math.round((answered / total) * 100) : null;
  const timing = periodTiming(review.createdAt, review.dueDate);
  const submitted = review.status === "submitted";
  const overdue = !!timing && timing.daysLeft < 0 && !submitted;

  return (
    <section aria-label="Review progress" className={cn(PANEL_CLASS, "min-h-[240px] gap-7")}>
      <BrandRing className="-bottom-[170px] -right-24 size-80 max-md:hidden" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-panel-ink">Review progress</span>
          <span
            className={cn(
              "font-display font-semibold leading-none tracking-[-0.03em] text-cream",
              percent === null ? "text-[32px] sm:text-[38px]" : "text-[44px] sm:text-[56px]",
            )}
          >
            {percent === null ? humanize(review.status) : `${percent}%`}
          </span>
        </div>
        <StatusBadge status={review.status} />
      </div>

      <div className="relative flex max-w-[620px] flex-col gap-4">
        {percent === null ? null : (
          <PanelBar label="Questions answered" percent={percent} />
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {percent === null ? null : (
            <span className="text-sm text-panel-ink">
              {answered} of {total} questions answered
            </span>
          )}
          {submitted && review.submittedAt ? (
            <span className="text-sm text-panel-ink">
              Submitted {formatDay(review.submittedAt)}
            </span>
          ) : null}
          {timing && !submitted ? (
            <>
              <span className="text-sm text-panel-ink">
                Due {format(timing.end, "d MMM yyyy")}
              </span>
              <span className="rounded-full bg-white/12 px-3 py-1.5 text-[13px] font-semibold text-cream">
                {overdue
                  ? `Overdue by ${days(-timing.daysLeft)}`
                  : periodCountdown(timing.untilStart, timing.daysLeft)}
              </span>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
