"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import {
  FeedbackCategoryTabs,
  type FeedbackCounts,
  type FeedbackTab,
} from "@/app/dashboard/performance/feedback/_components/feedback-category-tabs";
import FeedbackFormModal from "@/app/dashboard/performance/feedback/_components/FeedbackFormModal";
import FeedbackList from "@/app/dashboard/performance/feedback/_components/FeedbackList";
import FeedbackTypeDropdown from "@/app/dashboard/performance/feedback/_components/FeedbackTypeDropdown";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

type NewFeedbackType = "self" | "peer" | "manager_to_employee" | "employee_to_manager";

export default function FeedbackPage() {
  const [category, setCategory] = useState<FeedbackTab>("all");
  const [open, setOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<NewFeedbackType>("self");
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
      <PageHeader title="Feedback" description="Give feedback and see what you’ve received.">
        {settings ? (
          <FeedbackTypeDropdown
            onSelect={(type) => {
              setSelectedType(type as NewFeedbackType);
              setOpen(true);
            }}
            settings={settings}
            userRole={session?.user?.role || "employee"}
          />
        ) : null}
      </PageHeader>

      <FeedbackCategoryTabs value={category} onChange={setCategory} counts={counts}>
        {isPending ? (
          <Skeleton className="h-[320px] rounded-2xl" />
        ) : !feedbacks ? (
          <LoadError message="Your feedback didn’t load." onRetry={() => refetch()} />
        ) : (
          <FeedbackList feedbacks={feedbacks} selfService />
        )}
      </FeedbackCategoryTabs>

      <FeedbackFormModal open={open} setOpen={setOpen} type={selectedType} selfService />
    </>
  );
}
