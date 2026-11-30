"use client";

import { use } from "react";
import { useSession } from "next-auth/react";

import { useReport } from "@/features/reports/hooks/use-report";
import BackButton from "@/shared/ui/back-button";
import { CentaAIMark } from "@/shared/ui/centa-ai";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import type { ApplicationDetails } from "@/types/application";

import { CandidateApplicationView } from "../_components/CandidateApplicationView";
import { CandidateMessages } from "../_components/CandidateMessages";
import GradingSection from "../_components/GradingSection";
import InterviewDetails from "../_components/InterviewDetails";
import ResumeScoreSection from "../_components/ResumeScoreSection";
import StageHistorySection from "../_components/StageHistorySection";

export default function CandidateViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: session } = useSession();
  const { data, isPending, refetch } = useReport<ApplicationDetails>(
    ["candidate-application", id],
    `/api/applications/${id}`,
  );

  if (isPending) return <Skeleton className="h-[520px] max-w-5xl rounded-[20px]" />;
  if (!data) return <LoadError message="This candidate didn’t load." onRetry={() => refetch()} />;

  const currentInterviewer = data.interview?.interviewers.find(
    (interviewer) => interviewer.id === session?.user?.id,
  );

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <BackButton
        href={`/dashboard/recruitment/jobs/${data.application.jobId}`}
        label="Back to candidates"
        className="mb-0"
      />
      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="resume-score">
            <CentaAIMark size="sm" />
            <span className="ml-2">Resume score</span>
          </TabsTrigger>
          {data.interview ? (
            <>
              <TabsTrigger value="interview">Interview</TabsTrigger>
              <TabsTrigger value="grading">Grading</TabsTrigger>
            </>
          ) : null}
          <TabsTrigger value="stage-history">Stage history</TabsTrigger>
          <TabsTrigger value="messages">Messages</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="mt-5">
          <CandidateApplicationView data={data} />
        </TabsContent>
        <TabsContent value="resume-score" className="mt-5">
          <ResumeScoreSection score={data.application.resumeScore} />
        </TabsContent>
        {data.interview ? (
          <>
            <TabsContent value="interview" className="mt-5">
              <InterviewDetails data={data} />
            </TabsContent>
            <TabsContent value="grading" className="mt-5">
              {currentInterviewer ? (
                <GradingSection interviewers={[currentInterviewer]} interviewId={data.interview.id} />
              ) : (
                <DashboardCard title="Grading">
                  <EmptyNote>You aren’t an interviewer on this interview.</EmptyNote>
                </DashboardCard>
              )}
            </TabsContent>
          </>
        ) : null}
        <TabsContent value="stage-history" className="mt-5">
          <StageHistorySection stageHistory={data.stageHistory} />
        </TabsContent>
        <TabsContent value="messages" className="mt-5">
          <CandidateMessages
            candidateId={data.application.candidateId}
            applicationId={data.application.id}
            candidateName={data.candidate.fullName}
            candidateEmail={data.candidate.email}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
