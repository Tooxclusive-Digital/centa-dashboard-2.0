"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { ApprovalsHomeCard } from "@/features/approvals/ui/approvals-home-card";
import { ScheduleOneOnOneDialog } from "@/features/one-on-ones/ui/schedule-dialog";
import { Button } from "@/shared/ui/button";
import { rememberEmployees } from "@/shared/ui/employee-combobox";
import { DashboardCard, EmptyNote, Figure, Skeleton } from "@/shared/ui/dashboard-card";
import { FilterPills } from "@/shared/ui/filter-pills";
import { CalendarIcon, ChecklistIcon, EyeIcon, MessageIcon, TargetIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import type { RowAction } from "@/shared/ui/row-actions";

import { useStartReview, useTeamOverview } from "../hooks/use-team";
import type { ComingUp, TeamMember } from "../types";
import { ManagerTasksCard } from "./manager-tasks-card";
import { RecommendProbationDialog } from "./recommend-probation-dialog";
import { TeamComingUp } from "./team-coming-up";
import { TeamLeaveCalendar } from "./team-leave-calendar";
import { TeamRoster } from "./team-roster";

const COLUMNS = "grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12";
const MAIN = "flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-8";
const SIDE = "flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-4";

type Scope = "direct" | "all";

/** The people under you: how today is going, their work, and what's next. */
export function TeamView({ selfService = false }: { selfService?: boolean }) {
  const { data, isPending, refetch } = useTeamOverview();
  const [scope, setScope] = useState<Scope>("direct");
  const [recommending, setRecommending] = useState<ComingUp | null>(null);
  const [meetingWith, setMeetingWith] = useState<string | null>(null);

  const root = selfService ? "/ess" : "/dashboard";
  const reviewPath = (id: string) =>
    selfService ? `/ess/performance/reviews/team/${id}` : `/dashboard/performance/reviews/employee/${id}`;
  const startReview = useStartReview(reviewPath);

  // So pickers on the task and feedback forms can name someone straight away.
  useEffect(() => {
    if (!data) return;
    rememberEmployees(
      data.people.map((person) => ({
        id: person.id,
        firstName: person.name,
        email: person.email,
        jobRoleName: person.jobRole,
        departmentName: person.department,
        avatarUrl: person.avatarUrl,
      })),
    );
  }, [data]);

  const hasIndirect = Boolean(data?.people.some((person) => !person.isDirect));
  const directCount = data?.people.filter((person) => person.isDirect).length ?? 0;
  // Someone whose direct reports have all left still has people further down.
  const showAll = scope === "all" || directCount === 0;
  const people = useMemo(
    () => (data ? (showAll ? data.people : data.people.filter((person) => person.isDirect)) : []),
    [data, showAll],
  );
  const ids = useMemo(() => new Set(people.map((person) => person.id)), [people]);

  const header = (
    <PageHeader
      title="My team"
      description={data?.people.length ? `${directCount} reporting to you${data.cycle ? ` · ${data.cycle.name}` : ""}` : undefined}
    >
      {data?.people.length ? (
        <Button variant="outline" asChild>
          <Link href={`${root}/performance/one-on-ones`}>One-to-ones</Link>
        </Button>
      ) : null}
      {data?.canCalibrate ? (
        <Button variant="outline" asChild>
          <Link href={`${root}/performance/calibration`}>Calibration</Link>
        </Button>
      ) : null}
    </PageHeader>
  );

  if (isPending) {
    return (
      <>
        {header}
        <Skeleton className="h-[120px] rounded-[20px]" />
        <Skeleton className="h-[420px] rounded-[20px]" />
      </>
    );
  }
  if (!data) {
    return (
      <>
        {header}
        <LoadError message="Your team didn’t load." onRetry={() => refetch()} />
      </>
    );
  }
  if (!data.people.length) {
    return (
      <>
        {header}
        <DashboardCard title="Nobody reports to you yet">
          <EmptyNote>When people are added under you in the org chart, they’ll appear here.</EmptyNote>
        </DashboardCard>
      </>
    );
  }

  const back = `back=${encodeURIComponent(`${root}/team`)}`;
  const count = (...statuses: TeamMember["today"]["status"][]) =>
    people.filter((person) => statuses.includes(person.today.status)).length;

  const actionsFor = (member: TeamMember): (RowAction | false)[] => [
    {
      label: "Assign a task",
      icon: TargetIcon,
      href: `${root}/performance/goals/new?employeeId=${member.id}&${back}`,
      skipRowClick: true,
    },
    {
      label: "Schedule a one-to-one",
      icon: CalendarIcon,
      skipRowClick: true,
      onSelect: () => setMeetingWith(member.id),
    },
    {
      label: "Give feedback",
      icon: MessageIcon,
      href: `${root}/performance/feedback/new?type=manager_to_employee&recipient=${member.id}&${back}`,
      skipRowClick: true,
    },
    member.review
      ? { label: "Open review", icon: EyeIcon, href: reviewPath(member.review.id), skipRowClick: true }
      : member.canStartReview && data.cycle
        ? {
            label: "Start a review",
            icon: ChecklistIcon,
            disabled: startReview.isPending,
            skipRowClick: true,
            onSelect: () => startReview.mutate({ cycleId: data.cycle!.id, revieweeId: member.id }),
          }
        : false,
  ];

  return (
    <>
      {header}

      {hasIndirect ? (
        <FilterPills
          value={scope}
          onChange={setScope}
          label="Who to show"
          options={[
            { value: "direct", label: "Direct reports", count: directCount },
            { value: "all", label: "Everyone under me", count: data.people.length },
          ]}
        />
      ) : null}

      {/* Today and who's off share a row: the four figures don't need the width. */}
      <div className="grid grid-cols-1 items-stretch gap-4 sm:gap-5 xl:grid-cols-12">
        <DashboardCard title="Today" className="xl:col-span-4">
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4 xl:grid-cols-2">
            <Figure value={String(count("present", "late"))} label="In today" />
            <Figure value={String(count("late"))} label="Late" />
            <Figure value={String(count("on_leave"))} label="On leave" />
            <Figure value={String(count("absent"))} label="Not clocked in" />
          </div>
        </DashboardCard>
        <div className="flex min-w-0 xl:col-span-8 [&>*]:flex-1">
          <TeamLeaveCalendar today={data.today} leave={data.leave.filter((row) => ids.has(row.employeeId))} />
        </div>
      </div>

      <div className={COLUMNS}>
        <div className={MAIN}>
          <TeamRoster people={people} cycle={data.cycle} actionsFor={actionsFor} />
        </div>
        <div className={SIDE}>
          <ApprovalsHomeCard href={`${root}/approvals`} />
          <ManagerTasksCard tasks={data.managerTasks} />
          <TeamComingUp
            items={data.comingUp.filter((item) => ids.has(item.employeeId))}
            onRecommend={setRecommending}
            meetingHref={(meetingId) => `${root}/performance/one-on-ones/${meetingId}`}
          />
        </div>
      </div>

      <RecommendProbationDialog item={recommending} onClose={() => setRecommending(null)} />
      <ScheduleOneOnOneDialog
        open={meetingWith !== null}
        onOpenChange={(open) => !open && setMeetingWith(null)}
        employeeId={meetingWith ?? undefined}
        basePath={`${root}/performance/one-on-ones`}
      />
    </>
  );
}
