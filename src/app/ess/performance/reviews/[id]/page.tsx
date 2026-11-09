"use client";

import * as React from "react";
import { use, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { ReviewHero } from "@/app/dashboard/performance/reviews/_components/detail/review-hero";
import {
  CompetencyScoresCard,
  ReviewDetailsCard,
} from "@/app/dashboard/performance/reviews/_components/detail/review-sidebar";
import {
  commentFor,
  type ReviewDetail,
} from "@/app/dashboard/performance/reviews/_components/detail/types";
import GoalsSection from "@/app/dashboard/performance/reviews/_components/GoalsSection";
import QuestionnaireSection from "@/app/dashboard/performance/reviews/_components/QuestionnaireSection";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { CheckCircleIcon, CheckIcon, ChecklistIcon, TargetIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import SelfSummarySection from "../_components/SelfSummarySection";

type SelfReview = ReviewDetail & { selfSummary?: { summary?: string } | null };

type Tab = { value: string; label: string; icon: React.ReactNode; content: React.ReactNode };

const COLUMNS = "grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12";
const MAIN = "flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-8";
const SIDE = "flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-4";
const REFETCH = "assessment ess-appraisals";

/** The dashboard's review page, for the employee's own self assessment. */
export default function EssSelfAssessmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [busy, setBusy] = useState(false);

  const {
    data: review,
    isPending,
    refetch,
  } = useQuery<SelfReview>({
    queryKey: ["assessment", id],
    enabled: Boolean(session?.backendTokens?.accessToken) && !!id,
    queryFn: async () => {
      const res = await axios.get(`/api/performance-assessments/${id}`);
      return res.data.data;
    },
  });

  const startReview = useUpdateMutation({
    endpoint: `/api/performance-assessments/${id}/start`,
    successMessage: "Self assessment started",
    refetchKey: REFETCH,
  });

  const submitSelf = useCreateMutation({
    endpoint: `/api/performance-assessments/self/${id}/submit`,
    successMessage: "Self assessment submitted",
    refetchKey: REFETCH,
  });

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    await action();
    setBusy(false);
  };

  const back = (
    <BackButton href="/ess/performance/reviews" label="Back to appraisals" className="mb-0" />
  );

  if (isPending) {
    return (
      <>
        {back}
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-[240px] rounded-[20px]" />
      </>
    );
  }

  if (!review) {
    return (
      <>
        {back}
        <LoadError message="This appraisal didn’t load." onRetry={() => refetch()} />
      </>
    );
  }

  const notStarted = review.status === "not_started";
  const submitted = review.status === "submitted";

  const candidates: (Tab | false | undefined)[] = [
    review.questions && {
      value: "questions",
      label: "Values",
      icon: <ChecklistIcon className="size-4" />,
      content: (
        <QuestionnaireSection
          questions={review.questions}
          assessmentId={id}
          comment={commentFor(review, "questionnaire")}
          readOnly={submitted}
        />
      ),
    },
    {
      value: "goals",
      label: "Tasks",
      icon: <TargetIcon className="size-4" />,
      content: (
        <GoalsSection
          goals={review.goals ?? []}
          assessmentId={id}
          comment={commentFor(review, "goals")}
          readOnly={submitted}
          taskBasePath="/ess/performance/goals"
        />
      ),
    },
    {
      value: "summary",
      label: "Summary",
      icon: <CheckCircleIcon className="size-4" />,
      content: (
        <SelfSummarySection
          assessmentId={id}
          initialSummary={review.selfSummary?.summary ?? ""}
          disabled={submitted}
        />
      ),
    },
  ];
  const tabs = candidates.filter((tab): tab is Tab => Boolean(tab));

  return (
    <>
      {back}
      <PageHeader title="Self assessment" description={review.templateName}>
        {notStarted ? (
          <Button onClick={() => run(() => startReview())} disabled={busy}>
            <CheckIcon />
            Start assessment
          </Button>
        ) : submitted ? null : (
          <Button onClick={() => run(() => submitSelf())} disabled={busy}>
            <CheckIcon />
            Submit assessment
          </Button>
        )}
      </PageHeader>

      <div className={COLUMNS}>
        <div className={MAIN}>
          <ReviewHero review={review} />

          {notStarted ? (
            <DashboardCard title="This assessment hasn’t started">
              <p className="text-[15px] leading-relaxed text-ink-2">
                Start it to answer the questions and write your summary.
              </p>
            </DashboardCard>
          ) : (
            <Tabs defaultValue={tabs[0].value}>
              <TabsList>
                {tabs.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value} icon={tab.icon}>
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {tabs.map((tab) => (
                <TabsContent
                  key={tab.value}
                  value={tab.value}
                  forceMount
                  className="mt-5 data-[state=inactive]:hidden"
                >
                  {tab.content}
                </TabsContent>
              ))}
            </Tabs>
          )}
        </div>

        <div className={SIDE}>
          <ReviewDetailsCard review={review} />
          {review.questions && !notStarted ? (
            <CompetencyScoresCard questions={review.questions} />
          ) : null}
        </div>
      </div>
    </>
  );
}
