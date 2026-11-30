"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

export type Person = { id: string; name: string; avatarUrl: string | null };

/** Capitalises each part of a name ("ada obi" → "Ada Obi"), leaving the rest. */
export const personName = (name: string | null | undefined) =>
  (name ?? "").replace(/(^|[\s-])(\p{L})/gu, (_, gap: string, letter: string) => gap + letter.toUpperCase());

export type MeetingRow = {
  id: string;
  scheduledFor: string;
  status: "scheduled" | "completed" | "cancelled";
  /** "viewer": one you oversee (HR, or above its lead), to read only. */
  myRole: "manager" | "report" | "viewer";
  /** The other person, or for one you oversee, its lead. */
  withPerson: Person;
  manager?: Person;
  report?: Person;
};

export type AgendaItem = {
  id: string;
  body: string;
  isDone: boolean;
  goalId: string | null;
  goalTitle: string | null;
  mine: boolean;
};

export type Meeting = {
  id: string;
  scheduledFor: string;
  durationMins?: number;
  /** The video link, when it's on the manager's connected calendar. */
  meetingLink?: string | null;
  onCalendar?: boolean;
  status: MeetingRow["status"];
  sharedNotes: string;
  myRole: MeetingRow["myRole"];
  /** False for one you oversee: only the two people in it change it. */
  canEdit?: boolean;
  manager: Person;
  report: Person;
  agenda: AgendaItem[];
  privateNote: string;
  tasks: { id: string; title: string }[];
};

export function useMeetings() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery<MeetingRow[]>({
    queryKey: ["one-on-ones"],
    enabled: Boolean(session?.backendTokens?.accessToken),
    queryFn: async () => (await axios.get("/api/one-on-ones")).data.data,
  });
}

export function useMeeting(id: string) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery<Meeting>({
    queryKey: ["one-on-ones", id],
    enabled: Boolean(session?.backendTokens?.accessToken),
    queryFn: async () => (await axios.get(`/api/one-on-ones/${id}`)).data.data,
  });
}

/** Every change returns the whole meeting, so the page just swaps it in. */
export function useMeetingActions(id: string) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const failed = (error: unknown) => toast.error(extractErrorMessage(error));
  const swap = (meeting: Meeting) => {
    queryClient.setQueryData(["one-on-ones", id], meeting);
    void queryClient.invalidateQueries({ queryKey: ["one-on-ones"], exact: true });
  };
  const base = `/api/one-on-ones/${id}`;

  return {
    update: useMutation({
      mutationFn: async (body: Partial<Pick<Meeting, "status" | "sharedNotes" | "scheduledFor">>) =>
        (await axios.patch(base, body)).data.data as Meeting,
      onSuccess: swap,
      onError: failed,
    }),
    addItem: useMutation({
      mutationFn: async (body: { body: string; goalId?: string }) =>
        (await axios.post(`${base}/agenda`, body)).data.data as Meeting,
      onSuccess: swap,
      onError: failed,
    }),
    toggleItem: useMutation({
      mutationFn: async ({ itemId, isDone }: { itemId: string; isDone: boolean }) =>
        (await axios.patch(`${base}/agenda/${itemId}`, { isDone })).data.data as Meeting,
      onSuccess: swap,
      onError: failed,
    }),
    removeItem: useMutation({
      mutationFn: async (itemId: string) => (await axios.delete(`${base}/agenda/${itemId}`)).data.data as Meeting,
      onSuccess: swap,
      onError: failed,
    }),
    savePrivateNote: useMutation({
      mutationFn: (body: string) => axios.put(`${base}/private-note`, { body }),
      onError: failed,
    }),
  };
}

export function useCreateMeeting() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: { reportEmployeeId: string; scheduledFor: string; durationMins?: number }) =>
      (await axios.post("/api/one-on-ones", body)).data.data as { id: string },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["one-on-ones"] }),
    onError: (error) => toast.error(extractErrorMessage(error)),
  });
}
