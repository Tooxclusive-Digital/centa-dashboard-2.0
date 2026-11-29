"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { CheckIcon, PencilIcon, PlusIcon, UploadIcon } from "@/shared/ui/icons";
import PageHeader from "@/shared/ui/page-header";

import { TaskFeedbackCard } from "@/features/feedback/ui/task-feedback-card";
import { LoadError } from "@/shared/ui/load-error";
import { AttachmentModal } from "../AttachmentModal";
import GoalApprovalActions from "../GoalApprovalActions";
import { ProgressModal } from "../ProgressModal";
import { TaskActivity } from "./task-activity";
import { TaskProgressHero } from "./task-progress-hero";
import { TaskDetailsCard, TaskOwnerCard, TaskTeamCard } from "./task-sidebar";
import type { TaskDetail } from "./types";

const COLUMNS = "grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12";
const MAIN = "flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-8";
const SIDE = "flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-4";

function TaskDetailSkeleton() {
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

export function TaskDetailView({
  id,
  selfService = false,
}: {
  id: string;
  /** The employee portal's view of their own task. */
  selfService?: boolean;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [addingProgress, setAddingProgress] = useState(false);
  const [addingFile, setAddingFile] = useState(false);
  const [starting, setStarting] = useState(false);

  const {
    data: task,
    isPending,
    refetch,
  } = useQuery<TaskDetail>({
    queryKey: ["goal", id],
    queryFn: async () => {
      const res = await axios.get(`/api/performance-goals/${id}`);
      return res.data.data;
    },
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  const startTask = useUpdateMutation({
    endpoint: `/api/performance-goals/${id}/publish`,
    successMessage: "Task started",
    refetchKey: "goal",
  });

  const start = async () => {
    setStarting(true);
    await startTask({});
    setStarting(false);
  };

  return (
    <>
      <BackButton
        href={selfService ? "/ess/performance/goals" : "/dashboard/performance/goals"}
        label="Back to tasks"
        className="mb-0"
      />

      {isPending ? (
        <TaskDetailSkeleton />
      ) : !task ? (
        <LoadError message="This task didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          <PageHeader title={task.title} description={task.cycleName}>
            {task.status === "archived" ? null : (
              <Button variant="outline" asChild>
                <Link
                  href={`${selfService ? "/ess/performance/goals" : "/dashboard/performance/goals"}/${task.id}/edit`}
                >
                  <PencilIcon />
                  Edit
                </Link>
              </Button>
            )}
            {task.status === "pending_approval" ? (
              // The owner waits; their manager or HR decides.
              task.employeeId !== session?.employeeId ? (
                <GoalApprovalActions goal={task} refetchKey="goal" />
              ) : null
            ) : task.status === "draft" ? (
              <Button onClick={start} disabled={starting}>
                <CheckIcon />
                Start task
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setAddingFile(true)}>
                  <UploadIcon />
                  Upload file
                </Button>
                <Button onClick={() => setAddingProgress(true)}>
                  <PlusIcon />
                  {task.kpi ? "Log figure" : "Add progress"}
                </Button>
              </>
            )}
          </PageHeader>

          <div className={COLUMNS}>
            <div className={MAIN}>
              <TaskProgressHero task={task} />
              {task.description ? (
                <DashboardCard title="About this task">
                  <p className="whitespace-pre-line break-words text-[15px] leading-relaxed text-ink-2">
                    {task.description}
                  </p>
                </DashboardCard>
              ) : null}
              <TaskFeedbackCard task={task} />
              <TaskActivity task={task} />
            </div>
            <div className={SIDE}>
              <TaskDetailsCard task={task} selfService={selfService} />
              {task.team ? (
                <TaskTeamCard team={task.team} />
              ) : (
                <TaskOwnerCard task={task} selfService={selfService} />
              )}
            </div>
          </div>
        </>
      )}

      <ProgressModal
        isOpen={addingProgress}
        onClose={() => setAddingProgress(false)}
        goalId={id}
        progress={task?.updates?.[0]?.progress ?? 0}
        kpi={task?.kpi}
      />
      <AttachmentModal
        isOpen={addingFile}
        onClose={() => setAddingFile(false)}
        goalId={id}
      />
    </>
  );
}
