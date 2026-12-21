"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { type CompletionRow, type LearningStatus } from "@/features/learning/api";
import { DUE_COLUMN, STATUS_LABEL } from "@/features/learning/format";
import { courseHref, LEARN } from "@/features/learning/routes";
import { PersonDue, PersonStatus, RightFirstTime } from "@/features/learning/ui/course-people-view";
import { useReportData } from "@/features/reports/people/api";
import { downloadCsv } from "@/features/reports/people/csv";
import { count, percent } from "@/features/reports/people/format";
import {
  CsvMenu,
  PeopleReportSkeleton,
  ReportToolbar,
  SimpleTable,
  TILE_GRID,
} from "@/features/reports/people/ui";
import { CardLink, DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatTile } from "@/shared/ui/stat-tile";

const columns: ColumnDef<CompletionRow>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Name" />,
    cell: ({ row }) => (
      <div className="min-w-0">
        <div className="truncate font-medium text-ink">{row.original.name}</div>
        {row.original.jobRole ? <div className="truncate text-[13px] text-ink-3">{row.original.jobRole}</div> : null}
      </div>
    ),
  },
  {
    id: "course",
    accessorFn: (row) => row.course.title,
    header: ({ column }) => <SortHeader column={column} label="Course" />,
  },
  {
    accessorKey: "department",
    header: ({ column }) => <SortHeader column={column} label="Department" />,
    cell: ({ row }) => row.original.department ?? "—",
  },
  {
    accessorKey: "done",
    header: "Lessons",
    cell: ({ row }) => (
      <span className="tabular-nums">
        {row.original.done} of {row.original.total}
      </span>
    ),
  },
  {
    id: "right",
    header: "Right first time",
    cell: ({ row }) => <RightFirstTime person={row.original} />,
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
];

const having = (rows: CompletionRow[], status: LearningStatus) => rows.filter((row) => row.status === status).length;
const share = (part: number, whole: number) => (whole ? percent(Math.round((part / whole) * 1000) / 10) : "—");

/** Every course and everyone on it. */
export function CompletionReportView() {
  const router = useRouter();
  const [slug, setSlug] = useState("all");
  const { data, isPending, refetch } = useReportData<CompletionRow[]>("/api/learning/report");

  const courses = useMemo(
    () => [...new Map((data ?? []).map((row) => [row.course.slug, row.course])).values()],
    [data],
  );
  const rows = useMemo(() => (data ?? []).filter((row) => slug === "all" || row.course.slug === slug), [data, slug]);
  const finished = having(rows, "finished");
  const answered = rows.reduce((sum, row) => sum + row.answered, 0);
  const right = rows.reduce((sum, row) => sum + row.rightFirstTime, 0);
  const byCourse = courses
    .filter((course) => slug === "all" || course.slug === slug)
    .map((course) => {
      const on = rows.filter((row) => row.course.slug === course.slug);
      return { ...course, people: on.length, finished: having(on, "finished"), late: having(on, "late") };
    });

  return (
    <>
      <PageHeader title="Course completion">
        <CsvMenu
          disabled={!rows.length}
          files={[
            {
              label: "Everyone",
              download: () =>
                downloadCsv(`course-completion-${format(new Date(), "yyyy-MM-dd")}.csv`, rows, [
                  { header: "Name", value: (r) => r.name },
                  { header: "Job role", value: (r) => r.jobRole },
                  { header: "Department", value: (r) => r.department },
                  { header: "Course", value: (r) => r.course.title },
                  { header: "Status", value: (r) => STATUS_LABEL[r.status] },
                  { header: "Lessons done", value: (r) => r.done },
                  { header: "Lessons", value: (r) => r.total },
                  { header: "Questions answered", value: (r) => r.answered },
                  { header: "Right first time", value: (r) => r.rightFirstTime },
                  { header: "Assigned", value: (r) => r.assignedOn },
                  { header: "Assigned by", value: (r) => (r.selfAssigned ? "Themselves" : "Your company") },
                  { header: "Due", value: (r) => r.dueOn },
                  { header: "Finished", value: (r) => r.completedAt?.slice(0, 10) },
                ]),
            },
          ]}
        />
      </PageHeader>

      {courses.length > 1 ? (
        <ReportToolbar>
          <Select value={slug} onValueChange={setSlug}>
            <SelectTrigger className="w-[260px] bg-white" aria-label="Course">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All courses</SelectItem>
              {courses.map((course) => (
                <SelectItem key={course.slug} value={course.slug}>
                  {course.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </ReportToolbar>
      ) : null}

      {isPending ? (
        <PeopleReportSkeleton />
      ) : !data ? (
        <LoadError message="This report didn’t load." onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <DashboardCard title="Course completion" action={<CardLink href={LEARN}>Open Learn</CardLink>}>
          <EmptyNote>Nobody has a course yet. Assign one from Learn and it shows here.</EmptyNote>
        </DashboardCard>
      ) : (
        <>
          <div className={TILE_GRID}>
            <StatTile label="Finished" value={share(finished, rows.length)} footer={`${count(finished)} of ${count(rows.length)}`} />
            <StatTile label="Late" value={count(having(rows, "late"))} />
            <StatTile label="Not started" value={count(having(rows, "not_started"))} />
            <StatTile label="Right first time" value={share(right, answered)} footer={`Of ${count(answered)} answers`} />
          </div>

          <DashboardCard title="By course">
            <SimpleTable
              caption="Completion by course"
              rows={byCourse}
              rowKey={(row) => row.slug}
              columns={[
                { header: "Course", cell: (row) => <CardLink href={courseHref(row.slug)}>{row.title}</CardLink> },
                { header: "People", cell: (row) => count(row.people), numeric: true },
                { header: "Finished", cell: (row) => count(row.finished), numeric: true },
                { header: "Late", cell: (row) => count(row.late), numeric: true },
              ]}
            />
          </DashboardCard>

          <section aria-labelledby="everyone-title" className="flex flex-col gap-3">
            <h2 id="everyone-title" className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
              Everyone
            </h2>
            <DataTable
              columns={columns}
              data={rows}
              filterPlaceholder="Search people"
              onRowClick={(row) => router.push(`/dashboard/employees/${row.employeeId}`)}
              disableRowSelection
              preserveOrder
            />
          </section>
        </>
      )}
    </>
  );
}
