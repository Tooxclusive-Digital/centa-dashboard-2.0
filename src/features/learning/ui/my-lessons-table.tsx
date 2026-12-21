"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { focusRing } from "@/shared/ui/focus-ring";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatusBadge } from "@/shared/ui/status-badge";

import type { CourseColour, MyCourseDetail } from "../api";
import { myLessonHref } from "../routes";
import { PictureThumbnail } from "./slides/slide";

type LessonRow = MyCourseDetail["lessons"][number] & {
  href: string;
  colour: CourseColour;
  /** The one to take next. */
  next: boolean;
};

/** What's left first: next, changed, not started, done. */
const rank = (lesson: LessonRow) => (lesson.done ? 3 : lesson.next ? 0 : lesson.changed ? 1 : 2);

function LessonStatus({ lesson }: { lesson: LessonRow }) {
  if (lesson.done) return <StatusBadge status="completed" label="Done" className="normal-case" />;
  if (lesson.changed) return <StatusBadge status="pending" label="Changed, do again" className="normal-case" />;
  if (lesson.next) return <StatusBadge status="assigned" label="Next" className="normal-case" />;
  return <StatusBadge status="not_started" label="Not started" className="normal-case" />;
}

const columns: ColumnDef<LessonRow>[] = [
  {
    id: "lesson",
    accessorFn: (lesson) => lesson.code,
    header: ({ column }) => <SortHeader column={column} label="Lesson" />,
    cell: ({ row: { original: lesson } }) => (
      <div className="flex items-center gap-3.5">
        <PictureThumbnail
          colour={lesson.colour}
          picture={lesson.picture}
          className="w-[72px] shrink-0 overflow-hidden rounded-md"
        />
        <div className="flex min-w-0 flex-col items-start gap-0.5">
          <span className="text-[13px] text-ink-3">{lesson.code}</span>
          <Link
            href={lesson.href}
            className={cn("rounded-sm text-[15px] font-semibold leading-snug text-ink no-underline hover:underline", focusRing)}
          >
            {lesson.title}
          </Link>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "when",
    header: "When you need it",
    meta: { className: "hidden lg:table-cell" },
    cell: ({ row }) => <span className="font-normal text-ink-2">{row.original.when}</span>,
  },
  {
    id: "progress",
    accessorFn: rank,
    header: ({ column }) => <SortHeader column={column} label="Status" />,
    cell: ({ row }) => <LessonStatus lesson={row.original} />,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Open</span>,
    meta: { className: "text-right" },
    cell: ({ row: { original: lesson } }) => (
      <Button asChild variant="outline" size="sm">
        <Link href={lesson.href} aria-label={`${lesson.done ? "See again" : "Start"}: ${lesson.title}`} className="no-underline">
          {lesson.done ? "See again" : "Start"}
        </Link>
      </Button>
    ),
  },
];

/** Every lesson of a course, with its first screen at the side. A row opens its lesson. */
export function MyLessonsTable({ slug, course }: { slug: string; course: MyCourseDetail }) {
  const rows = useMemo<LessonRow[]>(
    () =>
      course.lessons.map((lesson) => ({
        ...lesson,
        href: myLessonHref(slug, lesson.code),
        colour: course.colour,
        next: lesson.code === course.next?.code,
      })),
    [slug, course],
  );
  return (
    <DataTable
      columns={columns}
      data={rows}
      showSearch={false}
      preserveOrder
      mobileRow={LessonMobileRow}
    />
  );
}

function LessonMobileRow({ row }: DataTableMobileRowProps<LessonRow>) {
  const lesson = row.original;
  return (
    <Link href={lesson.href} className={cn("flex items-center gap-3 p-4 no-underline active:bg-surface", focusRing)}>
      <PictureThumbnail
        colour={lesson.colour}
        picture={lesson.picture}
        className="w-16 shrink-0 self-start overflow-hidden rounded-md"
      />
      <span className="flex min-w-0 flex-col items-start gap-0.5">
        <span className="text-[13px] text-ink-3">{lesson.code}</span>
        <span className="text-[15px] font-semibold leading-snug text-ink">{lesson.title}</span>
        <span className="mt-1">
          <LessonStatus lesson={lesson} />
        </span>
      </span>
    </Link>
  );
}
