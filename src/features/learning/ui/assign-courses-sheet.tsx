"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/shared/ui/sheet";

import type { LibraryCourse } from "../api";
import { coursesLabel, lessonsLabel } from "../format";
import { rulesHref } from "../routes";
import { AssignForm } from "./assign-form";

/** Gives the courses ticked in the list to the same people, in one go. */
export function AssignCoursesSheet({
  courses,
  onClose,
  onAssigned,
}: {
  courses: LibraryCourse[] | null;
  onClose: () => void;
  onAssigned: () => void;
}) {
  return (
    <Sheet open={courses !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent className="w-[min(30rem,calc(100vw-1rem))] gap-6">
        {courses ? (
          <>
            <SheetHeader>
              <SheetTitle>Assign {coursesLabel(courses.length)}</SheetTitle>
              <SheetDescription>The same people get {courses.length > 1 ? "all of them" : "it"}, with the same due date.</SheetDescription>
            </SheetHeader>
            <ul aria-label="Courses" className="rounded-xl border border-line-soft px-4 py-1">
              {courses.map((course) => (
                <li key={course.slug} className="border-t border-line-faint py-2.5 first:border-t-0">
                  <p className="text-sm font-medium text-ink">{course.title}</p>
                  <p className="text-[13px] text-ink-3">
                    {lessonsLabel(course.lessons)}
                    {course.rulesToFill ? (
                      <>
                        {" · "}
                        <Link
                          href={rulesHref(course.slug)}
                          className={cn("rounded-sm font-medium text-warning-ink no-underline hover:underline", focusRing)}
                        >
                          {course.rulesToFill} still {course.rulesToFill === 1 ? "needs" : "need"} your company rules
                        </Link>
                      </>
                    ) : null}
                  </p>
                </li>
              ))}
            </ul>
            <AssignForm slugs={courses.map((course) => course.slug)} onAssigned={onAssigned} />
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
