"use client";

import { useRouter } from "next/navigation";
import { useNextPayDate } from "@/shared/hooks/use-next-pay-date";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";

import { isAxiosError } from "@/lib/axios";
import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { focusRing } from "@/shared/ui/focus-ring";
import { AlertCircleIcon } from "@/shared/ui/icons";
import { DashboardHomeSkeleton } from "@/shared/ui/page-skeletons";

import type { SummaryData } from "../model/types";
import { AnnouncementsCard } from "./announcements-card";
import { ApprovalsHomeCard } from "@/features/approvals/ui/approvals-home-card";
import { LeaveBalanceCard, TodoCard, UpcomingCard } from "@/features/home/ess/ui/ess-home-cards";

import { AttendanceCard } from "./attendance-card";
import { ClockControl } from "./clock-control";
import { GreetingHeader } from "./greeting-header";
import { HeadcountTiles } from "./headcount-tiles";
import { PaydayCard } from "./payday-card";
import { PayrollCostCard } from "./payroll-cost-card";
import { NotInTodayCard, OnLeaveCard, UpcomingBirthdaysCard } from "./people-cards";
import { SetupProgress } from "./setup-progress";
import { useMyDay } from "./use-my-day";
import { useNotInToday } from "./use-not-in-today";

const ADMIN_ROLES = ["admin", "super_admin", "hr_manager"];

export function DashboardHomeView() {
  const { data: session, status } = useSession();
  const axiosAuth = useAxiosAuth();
  const router = useRouter();

  // Managers see the people side of the home; payroll and setup are admin-only.
  const isAdmin = ADMIN_ROLES.includes(session?.user.role || "");
  const enabled = !!session?.backendTokens?.accessToken;

  const summaryQuery = useQuery<SummaryData | null>({
    queryKey: ["company-summary"],
    queryFn: async () => {
      try {
        const res = await axiosAuth.get("/api/company/summary");
        return res.data.data;
      } catch (error) {
        // Not everyone can see company totals; anything else is a real failure.
        if (isAxiosError(error) && error.response?.status === 403) return null;
        throw error;
      }
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  });

  const payDateQuery = useNextPayDate();
  // Your own cards sit among the company's: one home, nothing to switch.
  const myDay = useMyDay();
  const notInToday = useNotInToday();

  // Only the session gates the page; each card shows its own loading state.
  if (status === "loading") return <DashboardHomeSkeleton />;

  const summary = summaryQuery.data ?? undefined;
  const loading = summaryQuery.isLoading;
  const failed = summaryQuery.isError || payDateQuery.isError;

  return (
    <div className="flex-1 bg-canvas">
      <div className="flex w-full max-w-[1440px] flex-col gap-4 px-4 pb-12 pt-5 sm:gap-6 sm:px-6 sm:pt-7 lg:px-8">
        <GreetingHeader
          firstName={session?.user.firstName}
          showActions={isAdmin}
          trailing={myDay.canClock ? <ClockControl /> : null}
        />

        {failed ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger-ink"
          >
            <span className="flex items-center gap-2.5">
              <AlertCircleIcon className="size-[18px]" strokeWidth={2} />
              Some dashboard data didn’t load.
            </span>
            <button
              type="button"
              onClick={() => {
                if (summaryQuery.isError) summaryQuery.refetch();
                if (payDateQuery.isError) payDateQuery.refetch();
                router.refresh();
              }}
              className={cn("cursor-pointer rounded-md px-2 py-1 font-semibold underline underline-offset-2", focusRing)}
            >
              Retry
            </button>
          </div>
        ) : null}

        {isAdmin ? (
          <SetupProgress incomplete={summary?.onboardingTaskCompleted === false} />
        ) : null}

        <ApprovalsHomeCard href="/dashboard/approvals" />

        <div className="flex flex-wrap gap-4 sm:gap-5">
          <PaydayCard
            nextPayDate={payDateQuery.data}
            loading={payDateQuery.isLoading}
            canManagePayroll={isAdmin}
          />
          {myDay.show ? (
            <LeaveBalanceCard
              balance={myDay.summary?.leaveBalance}
              loading={myDay.loading}
              className="min-w-0 flex-[1_1_280px]"
            />
          ) : null}
          {/* A short announcements card, with who's on leave under it. */}
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 sm:gap-5">
            <AnnouncementsCard announcements={summary?.announcements} loading={loading} compact />
            <OnLeaveCard leaves={summary?.recentLeaves} loading={loading} />
          </div>
        </div>

        <HeadcountTiles data={summary} />

        {isAdmin ? (
          <div className="flex flex-wrap items-stretch gap-4 sm:gap-5">
            <PayrollCostCard summary={summary?.payrollSummary} loading={loading} />
            <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 max-sm:basis-full sm:gap-5">
              <UpcomingBirthdaysCard birthdays={summary?.upcomingBirthdays} loading={loading} />
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-stretch gap-4 sm:gap-5">
          <AttendanceCard summary={summary?.attendanceSummary} loading={loading} />
          {notInToday.show || myDay.show || !isAdmin ? (
            <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 max-sm:basis-full sm:gap-5">
              {notInToday.show ? (
                <NotInTodayCard
                  data={notInToday.data}
                  loading={notInToday.loading}
                  failed={notInToday.failed}
                />
              ) : null}
              {myDay.summary?.pendingChecklists ? (
                <TodoCard checklist={myDay.summary.pendingChecklists} />
              ) : null}
              {myDay.show ? <UpcomingCard summary={myDay.summary} loading={myDay.loading} /> : null}
              {/* Without the payroll card, birthdays sit here. */}
              {!isAdmin ? (
                <UpcomingBirthdaysCard birthdays={summary?.upcomingBirthdays} loading={loading} />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
