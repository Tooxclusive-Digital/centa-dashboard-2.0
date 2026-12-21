"use client";

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { addDays, format } from "date-fns";
import { useSession } from "next-auth/react";

import { formatDayRange, toDate } from "@/features/home/dashboard/model/format";
import { cn } from "@/lib/utils";
import { useAuth } from "@/shared/context/AuthContext";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useApprovalsSummary } from "@/features/approvals/hooks/use-approvals";
import { CardLink, DashboardCard, EmptyNote, Figure, Skeleton } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { CheckCircleIcon, PencilIcon } from "@/shared/ui/icons";
import { Avatars } from "@/shared/ui/avatars";

import EmployeeProfileModal from "./employee-profile-modal";
import type { EssSummary } from "./types";

const days = (n: number) => {
  const value = Number.isInteger(n) ? n : n.toFixed(1);
  return `${value} ${n === 1 ? "day" : "days"}`;
};

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-5 w-full" />
      <Skeleton className="h-5 w-4/5" />
      <Skeleton className="h-5 w-3/5" />
    </div>
  );
}

/* --------------------------------------------------------- Photo */

/** The signed-in person's photo, with a pencil to change it. */
export function AvatarEditor() {
  const { user, refreshUser } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ");

  const updateProfile = useUpdateMutation({
    endpoint: "api/auth/profile",
    successMessage: "Photo updated",
    refetchKey: "user profile",
    onSuccess: () => refreshUser(),
  });

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const avatar = reader.result as string;
      setPreview(avatar);
      await updateProfile({
        avatar,
        email: user?.email || "",
        first_name: user?.first_name || "",
        last_name: user?.last_name || "",
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative shrink-0">
      <Avatars name={name || "You"} src={preview ?? user?.avatar} size="lg" />
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={onPick}
        className="hidden"
      />
      <button
        type="button"
        aria-label="Change photo"
        onClick={() => inputRef.current?.click()}
        className={cn(
          "absolute -bottom-1 -right-1 flex size-6 cursor-pointer items-center justify-center rounded-full border border-line-soft bg-white text-primary",
          focusRing,
        )}
      >
        <PencilIcon className="size-3" strokeWidth={2.2} />
      </button>
    </div>
  );
}

/* --------------------------------------------------- Leave balance */

export function LeaveBalanceCard({
  balance,
  loading,
  className,
}: {
  balance?: EssSummary["leaveBalance"];
  loading: boolean;
  className?: string;
}) {
  return (
    <DashboardCard
      title="Leave balance"
      action={<CardLink href="/ess/leave">View leave</CardLink>}
      className={className}
    >
      {loading ? (
        <ListSkeleton />
      ) : !balance || balance.breakdown.length === 0 ? (
        <EmptyNote>No leave balance yet.</EmptyNote>
      ) : (
        <>
          <Figure value={days(balance.total)} label="Available across all leave types" />
          <ul className="flex flex-col">
            {balance.breakdown.map((item) => (
              <li
                key={item.type}
                className="flex items-center justify-between gap-3 border-t border-line-faint py-2.5 text-sm last:pb-0"
              >
                <span className="min-w-0 truncate text-ink-2">{item.type}</span>
                <span className="shrink-0 font-semibold tabular-nums text-ink">
                  {days(item.balance)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </DashboardCard>
  );
}

/* ------------------------------------------------------- Upcoming */

const MAX_UPCOMING = 5;

function DateBlock({ date }: { date: Date }) {
  return (
    <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-primary-soft leading-none text-primary">
      <span className="text-[10.5px] font-semibold uppercase">{format(date, "MMM")}</span>
      <span className="mt-0.5 font-display text-[17px] font-semibold">{format(date, "d")}</span>
    </span>
  );
}

/** Leave happening now, then the next public holidays. */
export function UpcomingCard({
  summary,
  loading,
  className,
}: {
  summary?: EssSummary;
  loading: boolean;
  className?: string;
}) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const leave = (summary?.recentLeaves ?? []).flatMap((l, i) => {
    const start = toDate(l.startDate);
    const end = toDate(l.endDate);
    if (!start || !end) return [];
    const started = start <= new Date();
    return [
      {
        key: `leave-${i}`,
        date: started ? end : start,
        title: l.leaveType,
        detail: `${started ? "You’re on leave" : "Approved leave"} · ${formatDayRange(start, end)}`,
      },
    ];
  });

  const holidays = (summary?.allHolidays ?? [])
    .flatMap((h) => {
      const date = toDate(h.date);
      return date && date >= today
        ? [{ key: `holiday-${h.id}`, date, title: h.name, detail: format(date, "EEEE") }]
        : [];
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  const rows = [...leave, ...holidays]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, MAX_UPCOMING);

  return (
    <DashboardCard title="Coming up" className={cn("gap-3.5", className)}>
      {loading ? (
        <ListSkeleton />
      ) : rows.length === 0 ? (
        <EmptyNote>No holidays coming up.</EmptyNote>
      ) : (
        <ul className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
          {rows.map((row) => (
            <li key={row.key} className="flex items-center gap-3">
              <DateBlock date={row.date} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-semibold text-ink">{row.title}</span>
                <span className="truncate text-[13px] text-ink-3">{row.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}

/* ----------------------------------------------------------- To do */

export function TodoCard({
  checklist,
  className,
}: {
  checklist: EssSummary["pendingChecklists"];
  className?: string;
}) {
  const tasks = checklist.filter((item) => item.checkListStatus === "pending");
  if (tasks.length === 0) return null;

  return (
    <DashboardCard title="To do" description="Finish these to complete your onboarding" className={cn("gap-3.5", className)}>
      <ul className="flex flex-col gap-3.5">
        {tasks.map((task) => {
          const start = toDate(task.startDate);
          const due = start ? addDays(start, task.dueDaysAfterStart) : null;
          const overdue = !!due && due < new Date();
          return (
            <li key={task.statusId} className="flex items-start gap-3">
              <CheckCircleIcon className="mt-0.5 size-5 shrink-0 text-ink-4" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-semibold text-ink">{task.title}</span>
                {due ? (
                  <span className={cn("text-[13px]", overdue ? "text-danger-ink" : "text-ink-3")}>
                    {overdue ? "Overdue since" : "Due"} {format(due, "d MMM yyyy")}
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    </DashboardCard>
  );
}

/* --------------------------------------------------------- My team */

type TeamNode = {
  id: string;
  name: string;
  title?: string;
  managerId: string | null;
  avatar: string | null;
};

type TeamContext = {
  me: TeamNode;
  manager: TeamNode | null;
  peers: TeamNode[];
  directReports: TeamNode[];
};

function shortName(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  const first = parts[0] ?? "";
  const last = parts[parts.length - 1] ?? "";
  if (!last || last === first) return first;
  return `${first} ${last[0].toUpperCase()}.`;
}

export function TeamCard({ className }: { className?: string }) {
  const { data: session, status } = useSession();
  const axios = useAxiosAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const employeeId = session?.employeeId ?? session?.user?.id ?? null;
  const { data: manages } = useApprovalsSummary();

  const { data, isLoading } = useQuery<TeamContext>({
    queryKey: ["my-team-context", employeeId],
    enabled: status === "authenticated" && !!employeeId,
    queryFn: async () => {
      const res = await axios.get(`/api/org-chart/my-team-context/${employeeId}`);
      return res.data.data;
    },
  });

  if (isLoading) return <Skeleton className={cn("h-[168px] rounded-[20px]", className)} />;
  // No team context for this ID (e.g. an admin with no employee record).
  if (!data?.me) return null;

  const members = [
    data.me,
    ...[...data.peers].sort((a, b) => a.name.localeCompare(b.name)),
  ];

  return (
    <DashboardCard
      title="My team"
      description={
        data.manager
          ? `Reporting to ${data.manager.name}${data.manager.title ? ` · ${data.manager.title}` : ""}`
          : undefined
      }
      action={manages?.hasTeam ? <CardLink href="/ess/team">People under you</CardLink> : undefined}
      className={className}
    >
      <ul className="no-scrollbar -mx-[22px] flex gap-1 overflow-x-auto px-[22px] sm:-mx-6 sm:px-6">
        {members.map((member) => (
          <li key={member.id} className="shrink-0">
            <button
              type="button"
              onClick={() => setSelectedId(member.id)}
              className={cn(
                "flex w-[76px] cursor-pointer flex-col items-center gap-2 rounded-xl py-1",
                focusRing,
              )}
            >
              <Avatars name={member.name} src={member.avatar} size="lg" />
              <span className="w-full truncate text-center text-[13px] font-medium text-ink-2">
                {member.id === data.me.id ? "Me" : shortName(member.name)}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <EmployeeProfileModal
        employeeId={selectedId}
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      />
    </DashboardCard>
  );
}
