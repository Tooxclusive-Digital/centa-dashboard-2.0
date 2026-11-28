"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { useToast } from "@/shared/hooks/use-toast";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import type { TeamOverview } from "../types";

export function useTeamOverview() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery<TeamOverview>({
    queryKey: ["team", "overview"],
    enabled: Boolean(session?.backendTokens?.accessToken),
    // One-to-ones in Coming up are opt-in: older apps can't show them.
    queryFn: async () =>
      (await axios.get("/api/team/overview", { params: { include: "one_on_ones" } })).data.data,
    refetchOnWindowFocus: true,
  });
}

/** Creates this cycle's manager review and opens it. The server makes you the reviewer. */
export function useStartReview(reviewPath: (id: string) => string) {
  const axios = useAxiosAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (body: { cycleId: string; revieweeId: string }) =>
      (await axios.post("/api/performance-assessments", { ...body, type: "manager" })).data.data as { id: string },
    onSuccess: ({ id }) => {
      void queryClient.invalidateQueries({ queryKey: ["team"] });
      router.push(reviewPath(id));
    },
    onError: (error) => toast({ title: extractErrorMessage(error), variant: "destructive" }),
  });
}
