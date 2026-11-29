"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import {
  FeedbackCategoryTabs,
  type FeedbackCounts,
  type FeedbackTab,
} from "@/app/dashboard/performance/feedback/_components/feedback-category-tabs";
import FeedbackList from "@/app/dashboard/performance/feedback/_components/FeedbackList";
import FeedbackTypeDropdown from "@/app/dashboard/performance/feedback/_components/FeedbackTypeDropdown";
import { FeedbackRequestsCard } from "@/features/feedback/ui/feedback-requests-card";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

export default function FeedbackPage() {
  const [category, setCategory] = useState<FeedbackTab>("all");
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const employeeId = session?.employeeId ?? session?.user?.id;
  const enabled = Boolean(session?.backendTokens?.accessToken && employeeId);

  const {
    data: feedbacks,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["feedbacks", category],
    enabled,
    queryFn: async () => {
      const params = new URLSearchParams();
      if (category !== "all") params.append("type", category);
      const res = await axios.get(`/api/feedback/employee/${employeeId}?${params.toString()}`);
      return res.data.data;
    },
  });

  const { data: settings } = useQuery({
    queryKey: ["feedback-settings"],
    enabled,
    queryFn: async () => {
      const res = await axios.get("/api/feedback/settings");
      return res.data.data;
    },
  });

  const { data: counts } = useQuery<FeedbackCounts>({
    queryKey: ["feedback-counts"],
    enabled,
    queryFn: async () => {
      const res = await axios.get(`/api/feedback/counts/employee/${employeeId}`);
      return res.data.data;
    },
  });

  return (
    <>
      <PageHeader title="Feedback">
        {settings ? (
          <FeedbackTypeDropdown
            basePath="/ess/performance/feedback"
            settings={settings}
            userRole={session?.user?.role || "employee"}
          />
        ) : null}
      </PageHeader>

      <FeedbackRequestsCard />

      <FeedbackCategoryTabs value={category} onChange={setCategory} counts={counts}>
        {isPending ? (
          <Skeleton className="h-[320px] rounded-2xl" />
        ) : !feedbacks ? (
          <LoadError message="Your feedback didn’t load." onRetry={() => refetch()} />
        ) : (
          <FeedbackList feedbacks={feedbacks} selfService />
        )}
      </FeedbackCategoryTabs>

    </>
  );
}
