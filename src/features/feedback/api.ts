import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

/** Quick feedback: praise, or something to work on. */
export type FeedbackKind = "praise" | "improve";

export const KIND_LABELS: Record<FeedbackKind, string> = {
  praise: "Praise",
  improve: "To work on",
};

export type TaskFeedbackItem = {
  id: string;
  body: string;
  kind: FeedbackKind | null;
  createdAt: string;
  /** Null when it was sent anonymously. */
  senderName: string | null;
  recipientName: string;
  mine: boolean;
};

export type FeedbackRequest = {
  id: string;
  status: "pending" | "given" | "declined";
  message: string | null;
  createdAt: string;
  goalId: string | null;
  goalTitle: string | null;
  requesterId: string;
  subjectId: string;
  subjectName: string;
  responderId: string;
  responderName: string;
};

/** Refreshed after giving, asking or declining. */
export const FEEDBACK_REFETCH = "task-feedback feedback-requests feedbacks feedback-counts";

/** Feedback on a task the user may read, with requests about it. */
export function useTaskFeedback(goalId: string) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery<{
    feedback: TaskFeedbackItem[];
    requestsForMe: FeedbackRequest[];
    myRequests: FeedbackRequest[];
  }>({
    queryKey: ["task-feedback", goalId],
    enabled: Boolean(session?.backendTokens?.accessToken && goalId),
    queryFn: async () => (await axios.get(`/api/feedback/task/${goalId}`)).data.data,
  });
}

/** Requests waiting on the user, and the ones they've made. */
export function useFeedbackRequests() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery<{ inbox: FeedbackRequest[]; sent: FeedbackRequest[] }>({
    queryKey: ["feedback-requests"],
    enabled: Boolean(session?.backendTokens?.accessToken),
    queryFn: async () => (await axios.get("/api/feedback/requests")).data.data,
  });
}

/** Whether the company lets people send feedback anonymously. */
export function useAllowAnonymous() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { data } = useQuery<{ allowAnonymous?: boolean }>({
    queryKey: ["feedback-settings"],
    enabled: Boolean(session?.backendTokens?.accessToken),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => (await axios.get("/api/feedback/settings")).data.data,
  });
  return data?.allowAnonymous === true;
}
