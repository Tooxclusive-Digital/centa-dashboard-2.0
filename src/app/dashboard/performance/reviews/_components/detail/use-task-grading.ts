"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useSession } from "next-auth/react";

import { useToast } from "@/shared/hooks/use-toast";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

/** One task in a manager review, with its ratings out of 5. */
export type GradedTask = {
  goalId: string;
  isShared: boolean;
  sharedTaskId: string | null;
  teamName: string | null;
  memberCount: number;
  rating: number | null;
  teamRating: number | null;
  score: number | null;
};

export type TaskGrading = {
  enabled: boolean;
  editable: boolean;
  teamWeight: number;
  tasks: GradedTask[];
  suggestedScore: number | null;
  ratedCount: number;
  totalCount: number;
};

const key = (assessmentId: string) => ["assessment", assessmentId, "grading"];

export function useTaskGrading(assessmentId: string) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery<TaskGrading | null>({
    queryKey: key(assessmentId),
    enabled: Boolean(session?.backendTokens?.accessToken),
    queryFn: async () => {
      try {
        return (await axios.get(`/api/performance-assessments/${assessmentId}/grading`)).data.data;
      } catch (error) {
        // Someone who can't see the ratings just doesn't get them.
        if (isAxiosError(error) && error.response?.status === 403) return null;
        throw error;
      }
    },
  });
}

/** Each star click saves, and the reply carries the new suggested score. */
export function useRateTask(assessmentId: string) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ path, rating }: { path: string; rating: number }) =>
      (await axios.put(`/api/performance-assessments/${assessmentId}/${path}`, { rating })).data.data as TaskGrading,
    onSuccess: (grading) => queryClient.setQueryData(key(assessmentId), grading),
    onError: (error) => toast({ title: extractErrorMessage(error), variant: "destructive" }),
  });
}
