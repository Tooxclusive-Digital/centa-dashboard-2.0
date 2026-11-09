"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { useToast } from "@/shared/hooks/use-toast";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import type { ApprovalKind, ApprovalsInbox, ApprovalsSummary, Decision, Delegations } from "../types";

function useApprovalsQuery<T>(key: string, url: string) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery<T>({
    queryKey: ["approvals", key],
    enabled: Boolean(session?.backendTokens?.accessToken),
    queryFn: async () => (await axios.get(url)).data.data as T,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}

export const useApprovalsInbox = () => useApprovalsQuery<ApprovalsInbox>("inbox", "/api/approvals/inbox");

/** The nav badge, and whether to show Approvals to this person at all. */
export const useApprovalsSummary = () => useApprovalsQuery<ApprovalsSummary>("summary", "/api/approvals/summary");

export const useDelegations = () => useApprovalsQuery<Delegations>("delegations", "/api/approvals/delegations");

type Single = { kind: ApprovalKind; id: string; decision: Decision; reason?: string };
type Bulk = { items: { kind: ApprovalKind; id: string }[]; decision: Decision; reason?: string };
type BulkResult = { succeeded: number; failed: number; results: { ok: boolean; error?: string }[] };

export function useApprovalActions() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Leave, expense and task lists hold the same requests, so mark them all stale.
  const refresh = () => queryClient.invalidateQueries({ refetchType: "active" });
  const failed = (error: unknown) =>
    toast({ title: extractErrorMessage(error), variant: "destructive" });

  const single = useMutation({
    mutationFn: ({ kind, id, decision, reason }: Single) =>
      axios.patch(`/api/approvals/${kind}/${id}`, { decision, reason }),
    onSuccess: (_data, { decision }) => {
      toast({ title: decision === "approve" ? "Approved" : "Rejected", variant: "success" });
      return refresh();
    },
    onError: failed,
  });

  const bulk = useMutation({
    mutationFn: async (body: Bulk) => (await axios.post("/api/approvals/bulk", body)).data.data as BulkResult,
    onSuccess: ({ succeeded, failed: notDone, results }, { decision }) => {
      const verb = decision === "approve" ? "approved" : "rejected";
      toast(
        notDone
          ? {
              title: `${succeeded} ${verb}, ${notDone} didn’t go through`,
              description: results.find((row) => !row.ok)?.error,
              variant: "destructive",
            }
          : { title: `${succeeded} ${verb}`, variant: "success" },
      );
      return refresh();
    },
    onError: failed,
  });

  return { single, bulk };
}

export function useDelegationActions() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["approvals"] });
  const failed = (error: unknown) =>
    toast({ title: extractErrorMessage(error), variant: "destructive" });

  const create = useMutation({
    mutationFn: (body: { delegateEmployeeId: string; startsOn: string; endsOn: string; note?: string }) =>
      axios.post("/api/approvals/delegations", body),
    onSuccess: () => {
      toast({ title: "Stand-in set", variant: "success" });
      return refresh();
    },
    onError: failed,
  });

  const revoke = useMutation({
    mutationFn: (id: string) => axios.delete(`/api/approvals/delegations/${id}`),
    onSuccess: () => {
      toast({ title: "Stand-in ended", variant: "success" });
      return refresh();
    },
    onError: failed,
  });

  return { create, revoke };
}
