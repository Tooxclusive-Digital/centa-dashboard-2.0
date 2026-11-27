"use client";

import { useState } from "react";
import Link from "next/link";
import { format, parseISO, isValid } from "date-fns";

import { cn } from "@/lib/utils";
import { useApprovalsSummary } from "@/features/approvals/hooks/use-approvals";
import { Avatars } from "@/shared/ui/avatars";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

import { useMeetings, type MeetingRow } from "../api";
import { ScheduleOneOnOneDialog } from "./schedule-dialog";

/** A meeting's time, or a dash if it can't be read, rather than failing the page. */
const meetingTime = (value: string | null | undefined, pattern: string) => {
  const date = value ? parseISO(value) : null;
  return date && isValid(date) ? format(date, pattern) : "–";
};

function MeetingList({ rows, basePath }: { rows: MeetingRow[]; basePath: string }) {
  return (
    <ul className="flex flex-col">
      {rows.map((row) => (
        <li key={row.id} className="border-t border-line-faint first:border-t-0">
          <Link
            href={`${basePath}/${row.id}`}
            className={cn("flex items-center gap-3 rounded-lg py-3 no-underline hover:bg-subtle", focusRing)}
          >
            <Avatars name={row.withPerson.name} src={row.withPerson.avatarUrl ?? undefined} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold capitalize text-ink">{row.withPerson.name}</span>
              <span className="block text-[13px] text-ink-3">{meetingTime(row.scheduledFor, "EEE d MMM yyyy, HH:mm")}</span>
            </span>
            <StatusBadge status={row.status as StatusBadgeProps["status"]} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Your one-to-ones, whichever side of the table you're on. */
export function OneOnOnesView({ selfService = false }: { selfService?: boolean }) {
  const { data, isPending, refetch } = useMeetings();
  const { data: summary } = useApprovalsSummary();
  const [scheduling, setScheduling] = useState(false);
  const basePath = selfService ? "/ess/performance/one-on-ones" : "/dashboard/performance/one-on-ones";

  const upcoming = (data ?? []).filter((row) => row.status === "scheduled");
  const past = (data ?? []).filter((row) => row.status !== "scheduled");

  return (
    <>
      <PageHeader title="One-to-ones" description="Only the two of you can see these.">
        {summary?.hasTeam ? (
          <Button onClick={() => setScheduling(true)}>
            <PlusIcon />
            Schedule
          </Button>
        ) : null}
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[260px] rounded-[20px]" />
      ) : !data ? (
        <LoadError message="Your one-to-ones didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          <DashboardCard title="Upcoming">
            {upcoming.length ? <MeetingList rows={upcoming} basePath={basePath} /> : <EmptyNote>Nothing booked.</EmptyNote>}
          </DashboardCard>
          {past.length ? (
            <DashboardCard title="Past">
              <MeetingList rows={past} basePath={basePath} />
            </DashboardCard>
          ) : null}
        </>
      )}

      <ScheduleOneOnOneDialog open={scheduling} onOpenChange={setScheduling} basePath={basePath} />
    </>
  );
}
