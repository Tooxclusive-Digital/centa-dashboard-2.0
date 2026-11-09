"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { PlusIcon } from "@/shared/ui/icons";
import PageHeader from "@/shared/ui/page-header";

import GoalModal from "../../goals/_components/GoalFormModal";
import CreateCycleModal from "../CreateCycleModal";
import { LoadError } from "@/shared/ui/load-error";
import {
  AssessmentsCard,
  FeedbackCard,
  TasksCard,
  TopPerformerCard,
} from "./activity-cards";
import { CycleHero, NoCycleHero } from "./cycle-hero";
import type { PerformanceOverview } from "./types";

const TOP_ROW = "grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12";
const CARD_ROW = "grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3";

function OverviewSkeleton() {
  return (
    <>
      <div className={TOP_ROW}>
        <Skeleton className="h-[300px] rounded-[20px] xl:col-span-8" />
        <Skeleton className="h-[300px] rounded-[20px] xl:col-span-4" />
      </div>
      <div className={CARD_ROW}>
        <Skeleton className="h-[340px] rounded-[20px]" />
        <Skeleton className="h-[340px] rounded-[20px]" />
        <Skeleton className="h-[340px] rounded-[20px] md:col-span-2 xl:col-span-1" />
      </div>
    </>
  );
}

export function PerformanceOverviewView() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [creatingCycle, setCreatingCycle] = useState(false);
  const [creatingTask, setCreatingTask] = useState(false);

  const { data, isPending, isError, refetch } = useQuery<PerformanceOverview>({
    queryKey: ["performance-overview"],
    queryFn: async () => {
      const res = await axios.get("/api/performance-report/overview");
      return res.data.data;
    },
    enabled: !!session?.backendTokens?.accessToken,
  });

  return (
    <>
      <PageHeader
        title="Performance"
        description="Cycles, assessments, tasks and feedback at a glance."
      >
        <Button variant="outline" onClick={() => setCreatingTask(true)}>
          <PlusIcon />
          Create task
        </Button>
        <Button onClick={() => setCreatingCycle(true)}>
          <PlusIcon />
          Create cycle
        </Button>
      </PageHeader>

      {isPending ? (
        <OverviewSkeleton />
      ) : !data ? (
        <LoadError
          message="The performance overview didn’t load."
          onRetry={() => refetch()}
        />
      ) : data.performanceCycle ? (
        <>
          <div className={TOP_ROW}>
            <CycleHero
              cycle={data.performanceCycle}
              assessments={data.assessmentActivity}
              className="xl:col-span-8"
            />
            <TopPerformerCard
              employees={data.topEmployees ?? []}
              className="xl:col-span-4"
            />
          </div>
          <div className={CARD_ROW}>
            <AssessmentsCard
              data={data.assessmentActivity}
              cycleId={data.performanceCycle.id}
            />
            <TasksCard data={data.goalPerformance} />
            <FeedbackCard
              data={data.feedbackActivity}
              className="md:col-span-2 xl:col-span-1"
            />
          </div>
        </>
      ) : (
        <NoCycleHero onCreate={() => setCreatingCycle(true)} />
      )}

      <CreateCycleModal open={creatingCycle} setOpen={setCreatingCycle} />
      <GoalModal open={creatingTask} setOpen={setCreatingTask} />
    </>
  );
}
