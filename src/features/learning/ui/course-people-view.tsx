"use client";

import { type ColumnDef, flexRender } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { FilterPills } from "@/shared/ui/filter-pills";
import { ArrowDownIcon, BellIcon, TrashIcon, UserIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { MobileRow } from "@/shared/ui/mobile-row";
import { SectionCard } from "@/shared/ui/page-container";
import PageHeader from "@/shared/ui/page-header";
import { PersonAvatar } from "@/shared/ui/person-avatar";
import { type RowAction, RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatTile } from "@/shared/ui/stat-tile";
import { StatusBadge } from "@/shared/ui/status-badge";

import {
  type CoursePerson,
  isUnfinished,
  type LearningStatus,
  useCertificateDownload,
  useCoursePeople,
  useRemind,
  useTakeOffCourse,
} from "../api";
import { DUE_COLUMN, peopleLabel, shortDay, STATUS_LABEL, STATUS_TONE } from "../format";
import { CourseSettingsButton } from "./course-settings-sheet";

/** The order HR works through them: late first, finished last. */
const STATUSES: LearningStatus[] = ["late", "changed", "in_progress", "not_started", "finished"];

/** Who's on a course and how far they've got. */
export function CoursePeopleView({ slug }: { slug: string }) {
  const { data, isPending, refetch } = useCoursePeople(slug);
  const remind = useRemind(slug);
  const certificates = useCertificateDownload();
  const [filter, setFilter] = useState<LearningStatus | "all">("all");
  const [leaving, setLeaving] = useState<CoursePerson | null>(null);
  const takeOff = useTakeOffCourse(slug);

  const people = data?.people ?? [];
  const count = (status: LearningStatus) => people.filter((person) => person.status === status).length;
  const finished = count("finished");
  // Someone who picked it themselves is only reminded by name.
  const toRemind = people.filter(
    (person) => isUnfinished(person.status) && !person.selfAssigned && !person.remindedToday,
  ).length;
  const certified = people.some((person) => person.hasCertificate);
  const rows = useMemo(
    () =>
      (data?.people ?? [])
        .filter((person) => filter === "all" || person.status === filter)
        .sort(
          (a, b) =>
            STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) ||
            (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999") ||
            a.name.localeCompare(b.name),
        ),
    [data, filter],
  );

  const columns = useMemo<ColumnDef<CoursePerson>[]>(() => {
    const actionsFor = (person: CoursePerson): (RowAction | false)[] => [
      { label: "Open profile", icon: UserIcon, href: `/dashboard/employees/${person.employeeId}` },
      isUnfinished(person.status) && {
        label: person.remindedToday ? "Reminded today" : "Remind",
        icon: BellIcon,
        disabled: person.remindedToday,
        skipRowClick: true,
        onSelect: () => remind.mutate([person.employeeId]),
      },
      person.hasCertificate && {
        label: "Certificate",
        icon: ArrowDownIcon,
        skipRowClick: true,
        onSelect: () => certificates.mutate({ slug, employeeId: person.employeeId }),
      },
      { label: "Take off this course", icon: TrashIcon, destructive: true, onSelect: () => setLeaving(person) },
    ];
    return [
      {
        accessorKey: "name",
        header: ({ column }) => <SortHeader column={column} label="Name" />,
        cell: ({ row: { original: person } }) => (
          <div className="flex min-w-0 items-center gap-3">
            <PersonAvatar name={person.name} src={person.avatarUrl} size="sm" />
            <div className="min-w-0">
              <div className="truncate font-medium text-ink">{person.name}</div>
              {person.jobRole ? <div className="truncate text-[13px] text-ink-3">{person.jobRole}</div> : null}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "done",
        header: ({ column }) => <SortHeader column={column} label="Lessons" />,
        cell: ({ row: { original: person } }) => (
          <span className="tabular-nums">
            {person.done} of {person.total}
          </span>
        ),
      },
      {
        id: "right",
        accessorFn: (person) => (person.answered ? person.rightFirstTime / person.answered : -1),
        header: ({ column }) => <SortHeader column={column} label="Right first time" />,
        cell: ({ row: { original: person } }) => <RightFirstTime person={person} />,
      },
      {
        ...DUE_COLUMN,
        header: ({ column }) => <SortHeader column={column} label="Due" />,
        cell: ({ row }) => <PersonDue person={row.original} />,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <PersonStatus person={row.original} />,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => <RowActions actions={actionsFor(row.original)} label={`Actions for ${row.original.name}`} />,
      },
    ];
    // The mutations' own functions don't change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, remind.mutate, certificates.mutate]);

  return (
    <>
      <PageHeader title="People">
        {people.length ? (
          <>
            {certified ? (
              <Button variant="outline" isLoading={certificates.isPending} onClick={() => certificates.mutate({ slug })}>
                {certificates.isPending ? null : <ArrowDownIcon />}
                Download certificates
              </Button>
            ) : null}
            {toRemind ? (
              <Button variant="outline" isLoading={remind.isPending} onClick={() => remind.mutate(undefined)}>
                {remind.isPending ? null : <BellIcon />}
                Remind {peopleLabel(toRemind)}
              </Button>
            ) : null}
            <CourseSettingsButton slug={slug}>Assign more people</CourseSettingsButton>
          </>
        ) : null}
      </PageHeader>

      {isPending ? (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {STATUSES.slice(1).map((status) => (
              <Skeleton key={status} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-96 rounded-[20px]" />
        </>
      ) : !data ? (
        <LoadError message="The people on this course didn’t load." onRetry={() => refetch()} />
      ) : people.length === 0 ? (
        <SectionCard className="flex flex-col items-center px-6 py-14 text-center">
          <h2 className="font-display text-lg font-semibold text-ink">Nobody has this course yet</h2>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-2">
            Assign it to everyone, to a job role or to people you choose. Who has finished shows here.
          </p>
          <CourseSettingsButton slug={slug} className="mt-5">
            Assign this course
          </CourseSettingsButton>
        </SectionCard>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatTile label="Finished" value={finished} footer={`Of ${peopleLabel(people.length)}`} />
            <StatTile label="In progress" value={count("in_progress") + count("changed")} footer={redoing(count("changed"))} />
            <StatTile label="Late" value={count("late")} />
            <StatTile label="Not started" value={count("not_started")} />
          </div>

          <DataTable
            columns={columns}
            data={rows}
            filterPlaceholder="Search people"
            disableRowSelection
            preserveOrder
            toolbarLeft={
              <FilterPills
                label="Status"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "all" as const, label: "All", count: people.length },
                  ...STATUSES.filter((status) => count(status) || status === filter).map((status) => ({
                    value: status,
                    label: STATUS_LABEL[status],
                    count: count(status),
                  })),
                ]}
              />
            }
            mobileRow={PersonMobileRow}
          />

          <DashboardCard
            title="Questions people get wrong"
            description="Wrong the first time they answered. A rule to go over with your team, or one to make clearer."
          >
            {data.missed.length ? (
              <ul className="flex flex-col">
                {data.missed.map((question) => (
                  <li
                    key={question.code + question.ask}
                    className="flex flex-col gap-1 border-t border-line-faint py-3.5 first:border-t-0 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:gap-4"
                  >
                    <span className="w-14 shrink-0 text-[13px] font-medium text-ink-3">{question.code}</span>
                    <span className="min-w-0 flex-1 text-sm font-medium text-ink">{question.ask}</span>
                    <span className="shrink-0 text-[13px] text-ink-2">
                      {question.wrong} of {peopleLabel(question.answered)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyNote>Nothing yet. Questions show here once someone gets one wrong.</EmptyNote>
            )}
          </DashboardCard>
        </>
      )}

      <ConfirmDialog
        open={Boolean(leaving)}
        onOpenChange={(open) => !open && setLeaving(null)}
        title={`Take ${leaving?.name ?? "them"} off this course?`}
        description="It goes from their courses, and they won’t be given it again automatically. If you assign it to them again, their progress is still there."
        confirmLabel="Take off"
        onConfirm={async () => {
          if (leaving) await takeOff.mutateAsync({ employeeId: leaving.employeeId, name: leaving.name });
        }}
      />
    </>
  );
}

const redoing = (changed: number) => (changed ? `${changed} redoing a changed lesson` : undefined);

export function RightFirstTime({ person }: { person: Pick<CoursePerson, "answered" | "rightFirstTime"> }) {
  if (!person.answered) return <span className="text-ink-4">—</span>;
  return (
    <span className="tabular-nums">
      {person.rightFirstTime} of {person.answered}
    </span>
  );
}

/** Someone who picked the course themselves has no date, so it says that instead. */
export function PersonDue({ person }: { person: Pick<CoursePerson, "dueOn"> }) {
  if (!person.dueOn) return <span className="font-normal text-ink-3">Self-assigned</span>;
  return <span className="tabular-nums">{shortDay(person.dueOn)}</span>;
}

export function PersonStatus({ person }: { person: Pick<CoursePerson, "status" | "completedAt"> }) {
  const finished = person.status === "finished" && person.completedAt;
  return (
    <StatusBadge
      status={STATUS_TONE[person.status]}
      label={finished ? `Finished ${shortDay(finished)}` : STATUS_LABEL[person.status]}
      className="normal-case"
    />
  );
}

function PersonMobileRow({ row }: DataTableMobileRowProps<CoursePerson>) {
  const person = row.original;
  const actions = row.getAllCells().find((cell) => cell.column.id === "actions");
  return (
    <div className="flex items-start gap-1 pr-2">
      <div className="min-w-0 flex-1">
        <MobileRow
          title={person.name}
          subtitle={person.jobRole}
          trailing={<PersonStatus person={person} />}
          details={[
            { label: "Lessons", value: `${person.done} of ${person.total}` },
            { label: "Due", value: <PersonDue person={person} /> },
          ]}
        />
      </div>
      {actions ? <div className="pt-3">{flexRender(actions.column.columnDef.cell, actions.getContext())}</div> : null}
    </div>
  );
}
