"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { KIND_LABELS } from "@/features/feedback/api";

import { safeBack } from "@/shared/utils/safe-back";

import { useReport } from "@/features/reports/hooks/use-report";
import BackButton from "@/shared/ui/back-button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import type { Feedback } from "@/types/performance/feedback.type";

import { DetailRow, formatDay } from "../../_components/detail-row";
import { humanize } from "../../_components/overview/types";

const COLUMNS = "grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12";

function FeedbackDetail({ id, selfService }: { id: string; selfService: boolean }) {
  const list = selfService ? "/ess/performance/feedback" : "/dashboard/performance/feedback";
  const back = useSearchParams().get("back");
  const backHref = safeBack(back, list);
  const { data, isPending, refetch } = useReport<Feedback>(["feedback", id], `/api/feedback/${id}`);

  const from = data?.isAnonymous ? "Anonymous" : data?.senderName || "–";

  return (
    <>
      <BackButton
        href={backHref}
        label={backHref === list ? "Back to feedback" : "Back"}
        className="mb-0"
      />
      {isPending ? (
        <>
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-[320px] rounded-[20px]" />
        </>
      ) : !data ? (
        <LoadError message="This feedback didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          <PageHeader
            title={data.type === "self" ? "Self feedback" : `Feedback for ${data.employeeName}`}
            description={`${humanize(data.type)} · ${formatDay(data.createdAt)}`}
          />
          <div className={COLUMNS}>
            <div className="flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-8">
              {data.body ? (
                <DashboardCard title={data.kind ? KIND_LABELS[data.kind] : "Feedback"}>
                  <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-2">{data.body}</p>
                </DashboardCard>
              ) : (
                <DashboardCard title="Responses">
                  {data.responses?.length ? (
                    <ol className="flex flex-col">
                      {data.responses.map((response, index) => (
                        <li key={index} className="border-t border-line-faint py-4 first:border-t-0 first:pt-0 last:pb-0">
                          <p className="text-sm font-semibold text-ink">{response.questionText}</p>
                          <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-2">
                            {response.answer || "–"}
                          </p>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <EmptyNote>No answers were given.</EmptyNote>
                  )}
                </DashboardCard>
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-4">
              <DashboardCard title="Details">
                <dl>
                  <DetailRow label="For">
                    <span className="capitalize">{data.employeeName || "–"}</span>
                  </DetailRow>
                  {data.jobRoleName ? <DetailRow label="Role">{data.jobRoleName}</DetailRow> : null}
                  <DetailRow label="From">
                    <span className="capitalize">{from}</span>
                  </DetailRow>
                  <DetailRow label="Type">{humanize(data.type)}</DetailRow>
                  {data.goalTitle && data.goalId ? (
                    <DetailRow label="Task">
                      <Link
                        href={`${selfService ? "/ess" : "/dashboard"}/performance/goals/${data.goalId}`}
                        className="text-primary underline-offset-[3px] hover:underline"
                      >
                        {data.goalTitle}
                      </Link>
                    </DetailRow>
                  ) : null}
                  <DetailRow label="Sent">{formatDay(data.createdAt)}</DetailRow>
                </dl>
              </DashboardCard>
            </div>
          </div>
        </>
      )}
    </>
  );
}

/** /feedback/[id], in the dashboard and the employee portal. */
export function FeedbackDetailPage({ id, selfService = false }: { id: string; selfService?: boolean }) {
  return (
    <Suspense fallback={null}>
      <FeedbackDetail id={id} selfService={selfService} />
    </Suspense>
  );
}
