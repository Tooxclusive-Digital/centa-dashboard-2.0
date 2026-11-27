"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { Avatars } from "@/shared/ui/avatars";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { ChevronRightIcon } from "@/shared/ui/icons";

import { formatDay } from "../../_components/detail-row";
import { humanize } from "../../_components/overview/types";
import CommentForm from "./CommentForm";
import type { ReviewFeedback } from "./detail/types";

export default function FeedbackSection({
  feedback,
  assessmentId,
  comment,
  readOnly = false,
}: {
  feedback: ReviewFeedback[];
  assessmentId: string;
  comment: string;
  readOnly?: boolean;
}) {
  const pathname = usePathname();

  if (!feedback.length) {
    return (
      <DashboardCard title="Feedback">
        <EmptyNote>No feedback received during this cycle.</EmptyNote>
      </DashboardCard>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <DashboardCard title="Feedback" description="Received during this cycle">
        <ul className="flex flex-col">
          {feedback.map((item) => (
            <li key={item.id} className="border-t border-line-faint first:border-t-0">
              <Link
                href={`${pathname.startsWith("/ess") ? "/ess" : "/dashboard"}/performance/feedback/${item.id}?back=${encodeURIComponent(pathname)}`}
                className={cn(
                  "group flex w-full cursor-pointer items-center gap-3 rounded-lg py-3 text-left no-underline",
                  focusRing,
                )}
              >
                <Avatars name={item.senderName} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink transition-colors group-hover:text-primary">
                    {item.senderName || "Unknown"}
                  </span>
                  <span className="block truncate text-[13px] text-ink-3">
                    {humanize(item.type)} · {item.questionsCount}{" "}
                    {item.questionsCount === 1 ? "question" : "questions"}
                  </span>
                </span>
                <span className="shrink-0 text-[13px] text-ink-3">
                  {formatDay(item.createdAt)}
                </span>
                <ChevronRightIcon className="size-4 shrink-0 text-ink-4" strokeWidth={2} />
              </Link>
            </li>
          ))}
        </ul>
      </DashboardCard>

      <CommentForm
        name="feedbackComment"
        assessmentId={assessmentId}
        comment={comment}
        readOnly={readOnly}
      />

    </div>
  );
}
