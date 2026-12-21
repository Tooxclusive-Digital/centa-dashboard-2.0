"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { focusRing } from "@/shared/ui/focus-ring";
import { PlayIcon } from "@/shared/ui/icons";
import { SortHeader } from "@/shared/ui/sort-header";

import type { Course, CourseColour } from "../api";
import { rulesHref } from "../routes";
import { PictureThumbnail } from "./slides/slide";

type LessonRow = Course["lessons"][number] & { colour: CourseColour; rulesAt: string; onPlay: () => void };

/** What's left to fill in comes first. */
const RULES = ["to_fill", "filled", "none"] as const;

/** Whether a lesson has the company's own rules in it yet, and where to write them. */
function Rules({ lesson }: { lesson: LessonRow }) {
  if (lesson.rules === "none") return <span className="font-normal text-ink-3">None needed</span>;
  const filled = lesson.rules === "filled";
  return (
    <Link
      href={lesson.rulesAt}
      aria-label={`${filled ? "Filled in" : "To fill in"}: company rules for ${lesson.title}`}
      className={cn(
        "whitespace-nowrap rounded-sm font-medium no-underline hover:underline",
        filled ? "text-success-ink" : "text-warning-ink",
        focusRing,
      )}
    >
      {filled ? "Filled in" : "To fill in"}
    </Link>
  );
}

function PlayButton({ lesson }: { lesson: LessonRow }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-9"
      title="Play"
      aria-label={`Play ${lesson.code} ${lesson.title}`}
      onClick={lesson.onPlay}
    >
      <PlayIcon />
    </Button>
  );
}

function Lesson({ lesson }: { lesson: LessonRow }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-3.5">
      <PictureThumbnail
        colour={lesson.colour}
        picture={lesson.picture}
        className="w-16 shrink-0 self-start overflow-hidden rounded-md sm:w-[72px] sm:self-center"
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[13px] font-normal text-ink-3">{lesson.code}</span>
        <span className="text-[15px] font-semibold leading-snug text-ink">{lesson.title}</span>
      </span>
    </span>
  );
}

const columns: ColumnDef<LessonRow>[] = [
  {
    id: "lesson",
    accessorFn: (lesson) => lesson.code,
    header: ({ column }) => <SortHeader column={column} label="Lesson" />,
    cell: ({ row }) => <Lesson lesson={row.original} />,
  },
  {
    accessorKey: "when",
    header: "When staff need it",
    meta: { className: "hidden lg:table-cell" },
    cell: ({ row }) => <span className="font-normal text-ink-2">{row.original.when}</span>,
  },
  {
    id: "rules",
    accessorFn: (lesson) => RULES.indexOf(lesson.rules),
    header: ({ column }) => <SortHeader column={column} label="Company rules" />,
    cell: ({ row }) => <Rules lesson={row.original} />,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Play</span>,
    meta: { className: "text-right" },
    cell: ({ row }) => <PlayButton lesson={row.original} />,
  },
];

/** Every lesson, with its first screen at the side. A row plays its lesson. */
export function CourseLessonsTable({ course, onPlay }: { course: Course; onPlay: (code: string) => void }) {
  const rows = useMemo<LessonRow[]>(
    () =>
      course.lessons.map((lesson) => ({
        ...lesson,
        colour: course.colour,
        rulesAt: `${rulesHref(course.slug)}#${lesson.code}`,
        onPlay: () => onPlay(lesson.code),
      })),
    [course, onPlay],
  );
  return (
    <DataTable
      columns={columns}
      data={rows}
      showSearch={false}
      preserveOrder
      onRowClick={(lesson) => lesson.onPlay()}
      mobileRow={LessonMobileRow}
    />
  );
}

function LessonMobileRow({ row }: DataTableMobileRowProps<LessonRow>) {
  const lesson = row.original;
  return (
    <div className="flex flex-col gap-2 p-4">
      <button
        type="button"
        aria-label={`Play ${lesson.code} ${lesson.title}`}
        onClick={lesson.onPlay}
        className={cn("flex cursor-pointer items-center gap-3 rounded-md text-left", focusRing)}
      >
        <Lesson lesson={lesson} />
        <PlayIcon className="size-[18px] shrink-0 text-ink-2" />
      </button>
      {lesson.rules === "none" ? null : (
        <p className="flex items-center justify-between gap-3 text-[13px]">
          <span className="text-ink-3">Company rules</span>
          <Rules lesson={lesson} />
        </p>
      )}
    </div>
  );
}
