"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { focusRing } from "@/shared/ui/focus-ring";
import { LoadError } from "@/shared/ui/load-error";
import { MobileRow } from "@/shared/ui/mobile-row";
import PageHeader from "@/shared/ui/page-header";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatusBadge } from "@/shared/ui/status-badge";

import { type LearningStatus, type MyCourse, useMyCourses } from "../api";
import { DUE_COLUMN, shortDay, STATUS_LABEL, STATUS_TONE } from "../format";
import { myCourseHref } from "../routes";
import { NoCourses } from "./my-courses-view";

/** Courses from HR, and ones they picked themselves. */
const givenBy = (course: MyCourse) => (course.selfAssigned ? "You" : "Your company");

/** What needs doing first. */
const STATUSES: LearningStatus[] = ["late", "changed", "in_progress", "not_started", "finished"];

function CourseStatus({ course }: { course: MyCourse }) {
  return <StatusBadge status={STATUS_TONE[course.status]} label={STATUS_LABEL[course.status]} className="normal-case" />;
}

function DueDate({ course }: { course: MyCourse }) {
  if (!course.dueOn) return <span className="font-normal text-ink-3">None</span>;
  return (
    <span className={cn("whitespace-nowrap tabular-nums", course.status === "late" && "text-danger-ink")}>
      {shortDay(course.dueOn)}
    </span>
  );
}

const columns: ColumnDef<MyCourse>[] = [
  {
    id: "progress",
    accessorFn: (course) => STATUSES.indexOf(course.status),
    header: ({ column }) => <SortHeader column={column} label="Status" />,
    cell: ({ row }) => <CourseStatus course={row.original} />,
  },
  {
    accessorKey: "title",
    header: ({ column }) => <SortHeader column={column} label="Course" />,
    cell: ({ row: { original: course } }) => (
      <Link
        href={myCourseHref(course.slug)}
        className={cn("rounded-sm font-semibold text-ink no-underline hover:underline", focusRing)}
      >
        {course.title}
      </Link>
    ),
  },
  {
    id: "givenBy",
    accessorFn: givenBy,
    header: ({ column }) => <SortHeader column={column} label="Given by" />,
    cell: ({ row }) => <span className="font-normal text-ink-2">{givenBy(row.original)}</span>,
  },
  {
    ...DUE_COLUMN,
    header: ({ column }) => <SortHeader column={column} label="Due date" />,
    cell: ({ row }) => <DueDate course={row.original} />,
  },
];

/** Every course you've had, in one list. A row opens its course. */
export function TrainingLogView() {
  const { data, isPending, refetch } = useMyCourses();

  return (
    <>
      <PageHeader title="Training log" />
      {isPending ? (
        <Skeleton className="h-72 rounded-[20px]" />
      ) : !data ? (
        <LoadError message="Your training log didn’t load." onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <NoCourses />
      ) : (
        <DataTable
          columns={columns}
          data={data}
          filterKey="title"
          filterPlaceholder="Search courses"
          preserveOrder
          mobileRow={CourseMobileRow}
        />
      )}
    </>
  );
}

function CourseMobileRow({ row }: DataTableMobileRowProps<MyCourse>) {
  const course = row.original;
  return (
    <MobileRow
      href={myCourseHref(course.slug)}
      title={course.title}
      trailing={<CourseStatus course={course} />}
      details={[
        { label: "Given by", value: givenBy(course) },
        { label: "Due date", value: <DueDate course={course} /> },
      ]}
    />
  );
}
