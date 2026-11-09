import { Avatars } from "@/shared/ui/avatars";
import { CardLink, DashboardCard } from "@/shared/ui/dashboard-card";
import { StatusBadge } from "@/shared/ui/status-badge";

import { DetailRow, formatDay } from "../../../_components/detail-row";
import { humanize } from "../../../_components/overview/types";
import { competencyScores, type QuestionGroups, type ReviewDetail } from "./types";

export function ReviewDetailsCard({ review }: { review: ReviewDetail }) {
  return (
    <DashboardCard title="Details">
      <dl className="flex flex-col">
        <DetailRow label="Status">
          <StatusBadge status={review.status} />
        </DetailRow>
        <DetailRow label="Type">{humanize(review.type)}</DetailRow>
        {review.cycleName ? <DetailRow label="Cycle">{review.cycleName}</DetailRow> : null}
        <DetailRow label="Form">{review.templateName}</DetailRow>
        <DetailRow label="Due date">{formatDay(review.dueDate)}</DetailRow>
        <DetailRow label="Created">{formatDay(review.createdAt)}</DetailRow>
        {review.submittedAt ? (
          <DetailRow label="Submitted">{formatDay(review.submittedAt)}</DetailRow>
        ) : null}
      </dl>
    </DashboardCard>
  );
}

export function ReviewPeopleCard({
  review,
  showProfileLink = true,
}: {
  review: ReviewDetail;
  showProfileLink?: boolean;
}) {
  return (
    <DashboardCard
      title="People"
      action={showProfileLink ? <CardLink href={`/dashboard/employees/${review.revieweeId}`}>View profile</CardLink> : undefined}
    >
      <div className="flex items-center gap-3.5">
        <Avatars name={review.revieweeName} src={review.revieweeAvatar} size="lg" />
        <p className="min-w-0 truncate text-[15.5px] font-semibold text-ink">
          {review.revieweeName}
        </p>
      </div>
      <dl className="flex flex-col">
        <DetailRow label="Department">{review.departmentName || "–"}</DetailRow>
        <DetailRow label="Reviewer">{review.reviewerName?.trim() || "–"}</DetailRow>
      </dl>
    </DashboardCard>
  );
}

/** Live averages per competency. Rendered nothing when no question can be scored. */
export function CompetencyScoresCard({ questions }: { questions: QuestionGroups }) {
  const scores = competencyScores(questions);
  if (scores.length === 0) return null;

  return (
    <DashboardCard title="Competency scores" description="Average out of 5, answered questions only">
      <ul className="flex flex-col gap-3.5">
        {scores.map(({ competency, score }) => (
          <li key={competency} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-ink-2">{competency}</span>
              <span className="shrink-0 font-semibold tabular-nums text-ink">
                {score === null ? "–" : score.toFixed(1)}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={competency}
              aria-valuemin={0}
              aria-valuemax={5}
              aria-valuenow={score ?? 0}
              className="h-1.5 overflow-hidden rounded-full bg-[#EDF0F2]"
            >
              <div
                className="h-1.5 rounded-full bg-[#1C8792]"
                style={{ width: `${((score ?? 0) / 5) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </DashboardCard>
  );
}
