"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { ApprovalsHomeCard } from "@/features/approvals/ui/approvals-home-card";
import { FeedCard } from "@/features/feed/ui/feed-card";
import { ShoutoutCard } from "@/features/feed/ui/shoutout-form";
import { GreetingHeader } from "@/features/home/dashboard/ui/greeting-header";
import { UpcomingBirthdaysCard } from "@/features/home/dashboard/ui/people-cards";
import { MyLearningCard } from "@/features/learning/ui/my-learning-card";
import { useAuth } from "@/shared/context/AuthContext";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { LoadError } from "@/shared/ui/load-error";

import { ClockCard } from "./clock-card";
import { AvatarEditor, LeaveBalanceCard, TeamCard, TodoCard, UpcomingCard } from "./ess-home-cards";
import { QuickActions } from "./quick-actions";
import type { EssSummary } from "./types";

// What you can do and what's going on, with the clock and your own things on
// the right. They end about level. The columns dissolve on phones, where `order-*` keeps the clock on top.
const COLUMNS = "grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12";
const MAIN = "contents xl:col-span-8 xl:flex xl:min-w-0 xl:flex-col xl:gap-5";
const SIDE = "contents xl:col-span-4 xl:flex xl:min-w-0 xl:flex-col xl:gap-5";

export function EssHomeView() {
  const { data: session, status } = useSession();
  const axios = useAxiosAuth();
  const { user, refreshUser } = useAuth();

  const employeeId = session?.employeeId ?? session?.user?.id ?? null;
  const signedIn = status === "authenticated" && !!employeeId;

  useEffect(() => {
    if (signedIn && !user) void refreshUser();
    // refreshUser is recreated each render; only re-run when the user changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, user]);

  const {
    data: summary,
    isPending,
    isError,
    refetch,
  } = useQuery<EssSummary>({
    queryKey: ["dashboard", employeeId],
    enabled: signedIn,
    queryFn: async () => {
      const res = await axios.get(`/api/company/employee-summary/${employeeId}`);
      return res.data.data;
    },
  });

  const loading = isPending;

  return (
    <>
      <GreetingHeader
        firstName={session?.user?.firstName}
        showActions={false}
        avatar={<AvatarEditor />}
      />

      {isError && !summary ? (
        <LoadError message="Some of your home page didn’t load." onRetry={() => refetch()} />
      ) : null}

      <div className={COLUMNS}>
        <div className={MAIN}>
          <ApprovalsHomeCard className="order-1" />
          <QuickActions className="order-2" />
          <ShoutoutCard className="order-4" />
          <div className="order-5 flex min-w-0">
            <FeedCard basePath="/ess/announcement" shoutoutButton={false} />
          </div>
          <TeamCard className="order-8" />
          <UpcomingCard summary={summary} loading={loading} className="order-7" />
        </div>

        <div className={SIDE}>
          <ClockCard className="order-1" />
          <MyLearningCard className="order-3" />
          {summary ? <TodoCard checklist={summary.pendingChecklists} className="order-3" /> : null}
          <LeaveBalanceCard
            balance={summary?.leaveBalance}
            loading={loading}
            className="order-6"
          />
          <div className="order-9 flex min-w-0 flex-col">
            <UpcomingBirthdaysCard birthdays={summary?.upcomingBirthdays} loading={loading} />
          </div>
        </div>
      </div>
    </>
  );
}
