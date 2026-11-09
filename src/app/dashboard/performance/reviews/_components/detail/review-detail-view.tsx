"use client";

import * as React from "react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { isAxiosError } from "@/lib/axios";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import {
  CheckCircleIcon,
  CheckIcon,
  ChecklistIcon,
  ClockIcon,
  MessageIcon,
  TargetIcon,
} from "@/shared/ui/icons";
import PageHeader from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { LoadError } from "@/shared/ui/load-error";
import { humanize } from "../../../_components/overview/types";
import AttendanceSection from "../AttendanceSection";
import ConclusionSection from "../Conclusion";
import FeedbackSection from "../FeedbackSection";
import GoalsSection from "../GoalsSection";
import QuestionnaireSection from "../QuestionnaireSection";
import { ReviewHero } from "./review-hero";
import {
  CompetencyScoresCard,
  ReviewDetailsCard,
  ReviewPeopleCard,
} from "./review-sidebar";
import {
  REVIEW_REFETCH_KEYS,
  commentFor,
  type ReviewConclusion,
  type ReviewDetail,
} from "./types";

const COLUMNS = "grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12";
const MAIN = "flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-8";
const SIDE = "flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-4";

type ReviewTab = {
  value: string;
  label: string;
  icon: React.ReactNode;
  content: React.ReactNode;
};

function ReviewDetailSkeleton() {
  return (
    <>
      <Skeleton className="h-10 w-72" />
      <div className={COLUMNS}>
        <div className={MAIN}>
          <Skeleton className="h-[240px] rounded-[20px]" />
          <Skeleton className="h-[320px] rounded-[20px]" />
        </div>
        <div className={SIDE}>
          <Skeleton className="h-[260px] rounded-[20px]" />
          <Skeleton className="h-[220px] rounded-[20px]" />
        </div>
      </div>
    </>
  );
}

export function ReviewDetailView({ id, selfService = false }: { id: string; selfService?: boolean }) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const role = session?.user?.role;
  const signedIn = Boolean(session?.backendTokens?.accessToken);
  const [starting, setStarting] = useState(false);

  const {
    data: review,
    isPending,
    refetch,
  } = useQuery<ReviewDetail>({
    queryKey: ["assessment", id],
    queryFn: async () => {
      const res = await axios.get(`/api/performance-assessments/${id}`);
      return res.data.data;
    },
    enabled: signedIn,
  });

  // "hidden": the API refused, e.g. it's your own review and it isn't finished.
  const conclusion = useQuery<ReviewConclusion | null | "hidden">({
    queryKey: ["assessment", id, "conclusion"],
    queryFn: async () => {
      try {
        const res = await axios.get(`/api/assessments/${id}/conclusion`);
        return res.data.data;
      } catch (error) {
        // The API answers 404 until a conclusion has been written.
        if (isAxiosError(error) && error.response?.status === 404) return null;
        if (isAxiosError(error) && error.response?.status === 403) return "hidden";
        throw error;
      }
    },
    enabled: signedIn,
  });

  const startReview = useUpdateMutation({
    endpoint: `/api/performance-assessments/${id}/start`,
    successMessage: "Review started",
    refetchKey: REVIEW_REFETCH_KEYS,
  });

  const start = async () => {
    setStarting(true);
    await startReview();
    setStarting(false);
  };

  const backHref = selfService
    ? "/ess/team"
    : review
      ? `/dashboard/performance/reviews/${review.cycleId}`
      : "/dashboard/performance/reviews";

  const body = () => {
    if (isPending) return <ReviewDetailSkeleton />;
    if (!review) {
      return <LoadError message="This review didn’t load." onRetry={() => refetch()} />;
    }

    const notStarted = review.status === "not_started";
    const { isReviewer, isHr } = review.viewer;
    // HR can open it on the reviewer's behalf; only the reviewer answers.
    const canStart = notStarted && (isReviewer || isHr);
    const reviewer = review.reviewerName?.trim() || "the reviewer";

    // Only the reviewer can answer, and only until the review is submitted.
    const locked = review.status === "submitted" || !isReviewer;

    const candidates: (ReviewTab | false | undefined)[] = [
      review.questions && {
        value: "questions",
        label: "Values",
        icon: <ChecklistIcon className="size-4" />,
        content: (
          <QuestionnaireSection
            questions={review.questions}
            assessmentId={id}
            comment={commentFor(review, "questionnaire")}
            readOnly={locked}
          />
        ),
      },
      review.goals && {
        value: "goals",
        label: "Tasks",
        icon: <TargetIcon className="size-4" />,
        content: (
          <GoalsSection
            goals={review.goals}
            assessmentId={id}
            comment={commentFor(review, "goals")}
            readOnly={locked}
          />
        ),
      },
      review.feedback && {
        value: "feedback",
        label: "Feedback",
        icon: <MessageIcon className="size-4" />,
        content: (
          <FeedbackSection
            feedback={review.feedback}
            assessmentId={id}
            comment={commentFor(review, "feedback")}
            readOnly={locked}
          />
        ),
      },
      review.attendance &&
        Object.keys(review.attendance).length > 0 && {
          value: "attendance",
          label: "Attendance",
          icon: <ClockIcon className="size-4" />,
          content: (
            <AttendanceSection
              attendance={review.attendance}
              assessmentId={id}
              comment={commentFor(review, "attendance")}
              readOnly={locked}
            />
          ),
        },
      {
        value: "conclusion",
        label: "Conclusion",
        icon: <CheckCircleIcon className="size-4" />,
        content: conclusion.isPending ? (
          <Skeleton className="h-[320px] rounded-[20px]" />
        ) : conclusion.data === "hidden" ? (
          <DashboardCard title="Conclusion">
            <EmptyNote>You’ll be able to see the conclusion once this review is finished.</EmptyNote>
          </DashboardCard>
        ) : conclusion.data === undefined ? (
          <LoadError
            message="The conclusion didn’t load."
            onRetry={() => conclusion.refetch()}
          />
        ) : (
          <ConclusionSection
            assessmentId={id}
            saved={conclusion.data}
            questions={review.questions}
            employeeName={review.revieweeName}
            role={role}
            viewer={review.viewer}
            reviewerName={review.reviewerName}
          />
        ),
      },
    ];
    const tabs = candidates.filter((tab): tab is ReviewTab => Boolean(tab));

    return (
      <>
        <PageHeader
          title={review.revieweeName}
          description={`${humanize(review.type)} review · ${review.cycleName ?? review.templateName}`}
        >
          {canStart ? (
            <Button onClick={start} disabled={starting}>
              <CheckIcon />
              Start review
            </Button>
          ) : null}
        </PageHeader>

        <div className={COLUMNS}>
          <div className={MAIN}>
            <ReviewHero review={review} />

            {notStarted ? (
              <DashboardCard title="This review hasn’t started">
                <p className="text-[15px] leading-relaxed text-ink-2">
                  {isReviewer
                    ? "Start the review to answer the questions and write the conclusion."
                    : isHr
                      ? `Starting it opens it for ${reviewer}. Only they can answer the questions and write the conclusion.`
                      : `Waiting for ${reviewer} to start it.`}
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
                {/* Kept mounted so text typed in one tab survives moving to another. */}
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
            <ReviewPeopleCard review={review} showProfileLink={!selfService} />
            {review.questions && !notStarted ? (
              <CompetencyScoresCard questions={review.questions} />
            ) : null}
          </div>
        </div>
      </>
    );
  };

  return (
    <>
      <BackButton href={backHref} label={selfService ? "Back to my team" : "Back to reviews"} className="mb-0" />
      {body()}
    </>
  );
}
