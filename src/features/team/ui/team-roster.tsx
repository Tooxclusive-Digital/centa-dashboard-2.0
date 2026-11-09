"use client";

import { createContext, useContext } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import { cn } from "@/lib/utils";
import { Avatars } from "@/shared/ui/avatars";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileRow } from "@/shared/ui/mobile-row";
import { RowActions, type RowAction } from "@/shared/ui/row-actions";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

import type { TeamMember, TeamOverview, TodayStatus } from "../types";

const TODAY: Record<TodayStatus, { label: string; className: string }> = {
  present: { label: "In", className: "bg-success-soft text-success-ink" },
  late: { label: "Late", className: "bg-warning-soft text-warning-ink" },
  absent: { label: "Not clocked in", className: "bg-danger-soft text-danger" },
  on_leave: { label: "On leave", className: "bg-primary-soft text-primary" },
  weekend: { label: "Weekend", className: "bg-[#F1F3F5] text-ink-2" },
  holiday: { label: "Holiday", className: "bg-[#F1F3F5] text-ink-2" },
  not_rostered: { label: "Not rostered", className: "bg-[#F1F3F5] text-ink-2" },
};

function TodayPill({ today }: { today: TeamMember["today"] }) {
  const { label, className } = TODAY[today.status] ?? TODAY.not_rostered;
  return (
    <span className="inline-flex items-center gap-2">
      <span className={cn("rounded-full px-2.5 py-1 text-[12.5px] font-semibold", className)}>{label}</span>
      {today.checkInTime ? (
        <span className="text-[13px] tabular-nums text-ink-3">{today.checkInTime.slice(0, 5)}</span>
      ) : null}
    </span>
  );
}

function TaskSummary({ member }: { member: TeamMember }) {
  const { open, overdue, waitingApproval, progress } = member.tasks;
  if (!open && !waitingApproval) return <span className="text-[13px] text-ink-3">No open tasks</span>;
  return (
    <span className="flex min-w-[140px] flex-col gap-1">
      {open ? (
        <span className="flex items-center gap-2">
          <span
            role="progressbar"
            aria-label={`${member.name}’s average task progress`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-1.5 w-20 overflow-hidden rounded-full bg-[#EDF0F2]"
          >
            <span className="block h-1.5 rounded-full bg-[#1C8792]" style={{ width: `${progress}%` }} />
          </span>
          <span className="text-[13px] font-semibold tabular-nums text-ink">{progress}%</span>
        </span>
      ) : null}
      <span className="text-[12.5px] text-ink-3">
        {[
          open ? `${open} open` : null,
          overdue ? `${overdue} overdue` : null,
          waitingApproval ? `${waitingApproval} to approve` : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </span>
  );
}

function ReviewState({ member, hasCycle }: { member: TeamMember; hasCycle: boolean }) {
  if (member.review) {
    return <StatusBadge status={(member.review.status ?? "not_started") as StatusBadgeProps["status"]} />;
  }
  return <span className="text-[13px] text-ink-3">{hasCycle ? "No review yet" : "No active cycle"}</span>;
}

type RosterProps = {
  people: TeamMember[];
  cycle: TeamOverview["cycle"];
  actionsFor: (member: TeamMember) => (RowAction | false)[];
};

// A context, so the phone row can be one stable component across renders.
const RosterContext = createContext<RosterProps | null>(null);

function RosterMobileRow({ row }: DataTableMobileRowProps<TeamMember>) {
  const { cycle, actionsFor } = useContext(RosterContext) as RosterProps;
  const member = row.original;
  return (
    <MobileRow
      title={member.name}
      subtitle={member.jobRole ?? undefined}
      trailing={<TodayPill today={member.today} />}
      details={[
        { label: "Tasks", value: <TaskSummary member={member} /> },
        { label: "Review", value: <ReviewState member={member} hasCycle={Boolean(cycle)} /> },
      ]}
    >
      <span className="flex justify-end">
        <RowActions actions={actionsFor(member)} />
      </span>
    </MobileRow>
  );
}

/** Everyone in view, with today's status, their work and what you can do next. */
export function TeamRoster({ people, cycle, actionsFor }: RosterProps) {
  const columns: ColumnDef<TeamMember>[] = [
    {
      accessorKey: "name",
      header: "Person",
      cell: ({ row }) => {
        const member = row.original;
        const line = member.isDirect
          ? member.jobRole
          : [member.jobRole, member.managerName ? `reports to ${member.managerName}` : null].filter(Boolean).join(" · ");
        return (
          <div className="flex items-center gap-3">
            <Avatars name={member.name} src={member.avatarUrl ?? undefined} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold capitalize text-ink">{member.name}</p>
              {line ? <p className="truncate text-[12.5px] text-ink-3">{line}</p> : null}
            </div>
          </div>
        );
      },
    },
    { id: "today", header: "Today", cell: ({ row }) => <TodayPill today={row.original.today} /> },
    { id: "tasks", header: "Tasks", cell: ({ row }) => <TaskSummary member={row.original} /> },
    {
      id: "review",
      header: cycle ? `Review · ${cycle.name}` : "Review",
      cell: ({ row }) => <ReviewState member={row.original} hasCycle={Boolean(cycle)} />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => <RowActions actions={actionsFor(row.original)} />,
    },
  ];

  return (
    <RosterContext.Provider value={{ people, cycle, actionsFor }}>
      <DataTable
        columns={columns}
        data={people}
        filterKey="name"
        filterPlaceholder="Search your team"
        mobileRow={RosterMobileRow}
        hideTableOnMobile
      />
    </RosterContext.Provider>
  );
}
