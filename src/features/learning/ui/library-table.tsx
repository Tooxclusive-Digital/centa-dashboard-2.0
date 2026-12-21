"use client";

import type { Column, ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { DataTable, type DataTableMobileRowProps, type DataTableSelectionAction } from "@/shared/ui/data-table";
import { FilterSelect } from "@/shared/ui/filter-select";
import { focusRing } from "@/shared/ui/focus-ring";
import { PlayIcon, SettingsIcon } from "@/shared/ui/icons";
import { MobileRow } from "@/shared/ui/mobile-row";
import { SortHeader } from "@/shared/ui/sort-header";

import { type LibraryCourse, useSetOpen } from "../api";
import { categoriesOf, lessonsLabel } from "../format";
import { courseHref, peopleHref } from "../routes";
import { AssignCoursesSheet } from "./assign-courses-sheet";
import { CourseDialog } from "./course-dialog";
import { CourseSettingsSheet } from "./course-settings-sheet";

type CourseRow = LibraryCourse & { onSettings: () => void; onView: () => void };

/** Its numbers, in the order they're shown. */
const COUNTS = [
  { key: "assigned", label: "Assigned", of: (course: LibraryCourse) => course.assigned },
  { key: "selfAssigned", label: "Self-assigned", of: (course: LibraryCourse) => course.selfAssigned },
  { key: "finished", label: "Completed", of: (course: LibraryCourse) => course.finished },
  { key: "late", label: "Overdue", of: (course: LibraryCourse) => course.late },
] as const;

function Count({ course, count }: { course: CourseRow; count: (typeof COUNTS)[number] }) {
  const value = count.of(course);
  if ((count.key === "assigned" || count.key === "selfAssigned") && value) {
    return (
      <Link
        href={peopleHref(course.slug)}
        aria-label={`${value} ${count.label.toLowerCase()}, ${course.title}. See the people`}
        className={cn("rounded-sm font-semibold tabular-nums text-ink no-underline hover:underline", focusRing)}
      >
        {value}
      </Link>
    );
  }
  return (
    <span className={cn("tabular-nums", !value ? "font-normal text-ink-3" : count.key === "late" ? "text-danger-ink" : "text-ink")}>
      {value}
    </span>
  );
}

function CourseActions({ course }: { course: CourseRow }) {
  return (
    <div className="flex items-center gap-1 sm:justify-end">
      <Button
        variant="ghost"
        size="icon"
        className="size-9"
        title="View"
        aria-label={`View ${course.title}`}
        onClick={course.onView}
      >
        <PlayIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-9"
        title="Settings"
        aria-label={`Settings for ${course.title}`}
        onClick={course.onSettings}
      >
        <SettingsIcon />
      </Button>
    </div>
  );
}

const columns: ColumnDef<CourseRow>[] = [
  {
    accessorKey: "title",
    header: ({ column }) => <SortHeader column={column} label="Course" />,
    cell: ({ row: { original: course } }) => (
      <div className="flex min-w-0 flex-col gap-0.5">
        <Link
          href={courseHref(course.slug)}
          className={cn("self-start rounded-sm text-[15px] font-semibold leading-snug text-ink no-underline hover:underline", focusRing)}
        >
          {course.title}
        </Link>
        <span className="text-[13px] font-normal text-ink-3">
          {lessonsLabel(course.lessons)} · For {course.audience}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "category",
    header: ({ column }) => <SortHeader column={column} label="Category" />,
    // It can still be picked above, so on a tablet the names get the room.
    meta: { className: "hidden xl:table-cell" },
    cell: ({ row }) => <span className="whitespace-nowrap font-normal text-ink-2">{row.original.category}</span>,
  },
  ...COUNTS.map(
    (count): ColumnDef<CourseRow> => ({
      id: count.key,
      accessorFn: count.of,
      header: ({ column }: { column: Column<CourseRow, unknown> }) => <SortHeader column={column} label={count.label} />,
      cell: ({ row }) => <Count course={row.original} count={count} />,
    }),
  ),
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <CourseActions course={row.original} />,
  },
];

/**
 * Every course and how it's going, to set up or look through without leaving
 * the page. Tick several to assign or open them together.
 */
export function LibraryTable({ courses }: { courses: LibraryCourse[] }) {
  const [settingUp, setSettingUp] = useState<LibraryCourse | null>(null);
  const [assigning, setAssigning] = useState<{ courses: LibraryCourse[]; clearSelection: () => void } | null>(null);
  const setOpen = useSetOpen();
  const [viewing, setViewing] = useState<LibraryCourse | null>(null);
  const [category, setCategory] = useState("all");
  const rows = useMemo<CourseRow[]>(
    () =>
      courses
        .filter((course) => category === "all" || course.category === category)
        .map((course) => ({
          ...course,
          onSettings: () => setSettingUp(course),
          onView: () => setViewing(course),
        })),
    [courses, category],
  );
  const openAction = (label: string, open: boolean): DataTableSelectionAction<CourseRow> => ({
    label,
    // Nothing to do if they all are already.
    disabled: ({ selectedData }) => setOpen.isPending || selectedData.every((course) => course.open === open),
    onClick: ({ selectedData, clearSelection }) =>
      setOpen.mutate({ slugs: selectedData.map((course) => course.slug), open }, { onSuccess: clearSelection }),
  });
  return (
    <>
      <DataTable
        columns={columns}
        data={rows}
        filterKey="title"
        filterPlaceholder="Search courses"
        preserveOrder
        mobileRow={CourseMobileRow}
        getRowId={(course) => course.slug}
        enableSelection
        selectionActions={[
          {
            label: "Assign",
            variant: "default",
            onClick: ({ selectedData, clearSelection }) => setAssigning({ courses: selectedData, clearSelection }),
          },
          openAction("Open to staff", true),
          openAction("Close to staff", false),
        ]}
        toolbarLeft={
          <FilterSelect
            label="Category"
            allLabel="All categories"
            value={category}
            onChange={setCategory}
            options={categoriesOf(courses)}
          />
        }
      />
      <CourseSettingsSheet course={settingUp} onClose={() => setSettingUp(null)} />
      <AssignCoursesSheet
        courses={assigning?.courses ?? null}
        onClose={() => setAssigning(null)}
        onAssigned={() => {
          assigning?.clearSelection();
          setAssigning(null);
        }}
      />
      <CourseDialog course={viewing} onClose={() => setViewing(null)} />
    </>
  );
}

function CourseMobileRow({ row }: DataTableMobileRowProps<CourseRow>) {
  const course = row.original;
  return (
    <MobileRow
      title={
        <Link href={courseHref(course.slug)} className={cn("rounded-sm text-ink no-underline", focusRing)}>
          {course.title}
        </Link>
      }
      subtitle={`${lessonsLabel(course.lessons)} · For ${course.audience}`}
      trailing={
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(on) => row.toggleSelected(on === true)}
          aria-label={`Select ${course.title}`}
        />
      }
      details={[
        { label: "Category", value: course.category },
        ...COUNTS.map((count) => ({ label: count.label, value: <Count course={course} count={count} /> })),
      ]}
    >
      <CourseActions course={course} />
    </MobileRow>
  );
}
