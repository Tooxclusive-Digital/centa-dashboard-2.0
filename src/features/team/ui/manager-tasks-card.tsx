"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/shared/hooks/use-toast";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Checkbox } from "@/shared/ui/checkbox";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import type { ManagerTask } from "../types";

/** Onboarding and offboarding items that fall to you. Hidden when there are none. */
export function ManagerTasksCard({ tasks }: { tasks: ManagerTask[] }) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const complete = useMutation({
    mutationFn: (task: ManagerTask) => axios.patch(`/api/team/tasks/${task.kind}/${task.id}/complete`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["team"] }),
    onError: (error) => toast({ title: extractErrorMessage(error), variant: "destructive" }),
  });

  if (!tasks.length) return null;
  return (
    <DashboardCard title="To do for your team" description="From onboarding and offboarding">
      <ul className="flex flex-col gap-3">
        {tasks.map((task) => (
          <li key={`${task.kind}-${task.id}`} className="flex items-start gap-3">
            <Checkbox
              className="mt-0.5"
              aria-label={`Mark “${task.title}” as done`}
              disabled={complete.isPending}
              onCheckedChange={(checked) => {
                if (checked === true) complete.mutate(task);
              }}
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">{task.title}</p>
              <p className="text-[13px] capitalize text-ink-3">
                {task.employeeName} · {task.kind}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </DashboardCard>
  );
}
