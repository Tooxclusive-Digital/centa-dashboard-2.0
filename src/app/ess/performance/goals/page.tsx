"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import GoalList from "@/app/dashboard/performance/goals/_components/GoalList";
import {
  TaskStatusTabs,
  type TaskCounts,
} from "@/app/dashboard/performance/goals/_components/task-status-tabs";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import GoalModal from "./_components/GoalFormModal";

export default function GoalsPage() {
  const [status, setStatus] = useState("published");
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const employeeId = session?.employeeId ?? session?.user?.id;
  const enabled = Boolean(session?.backendTokens?.accessToken && employeeId);

  const {
    data: goals,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["goals", status],
    enabled,
    queryFn: async () => {
      const res = await axios.get(`/api/performance-goals/employee/${employeeId}?status=${status}`);
      return res.data.data;
    },
  });

  const { data: counts } = useQuery<TaskCounts>({
    queryKey: ["goals-counts"],
    enabled,
    queryFn: async () => {
      const res = await axios.get(`/api/performance-goals/status-counts/employee/${employeeId}`);
      return res.data.data;
    },
  });

  return (
    <>
      <PageHeader title="Tasks" description="Keep track of what you’re working on.">
        <Button onClick={() => setOpen(true)}>
          <PlusIcon />
          Create task
        </Button>
      </PageHeader>

      <TaskStatusTabs value={status} onChange={setStatus} counts={counts}>
        {isPending ? (
          <Skeleton className="h-[320px] rounded-2xl" />
        ) : !goals ? (
          <LoadError message="Your tasks didn’t load." onRetry={() => refetch()} />
        ) : (
          <GoalList goals={goals} selfService />
        )}
      </TaskStatusTabs>

      <GoalModal open={open} setOpen={setOpen} />
    </>
  );
}
