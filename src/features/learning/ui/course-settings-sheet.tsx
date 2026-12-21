"use client";

import { useState } from "react";

import { Button, type ButtonProps } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/shared/ui/sheet";

import { type LibraryCourse, useCourse } from "../api";
import { lessonsLabel } from "../format";
import { CourseSettings } from "./course-settings";

/** A course's settings, over whichever page you're on. */
export function CourseSettingsSheet({
  course,
  onClose,
}: {
  course: Pick<LibraryCourse, "slug" | "title" | "lessons" | "audience"> | null;
  onClose: () => void;
}) {
  return (
    <Sheet open={course !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent className="w-[min(30rem,calc(100vw-1rem))] gap-6">
        {course ? (
          <>
            <SheetHeader>
              <SheetTitle>{course.title} settings</SheetTitle>
              <SheetDescription>
                {lessonsLabel(course.lessons)}, written for {course.audience}.
              </SheetDescription>
            </SheetHeader>
            <Settings slug={course.slug} onDone={onClose} />
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

/** A button that opens a course's settings. */
export function CourseSettingsButton({ slug, ...button }: { slug: string } & Omit<ButtonProps, "onClick">) {
  const { data: course } = useCourse(slug);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button {...button} disabled={!course} onClick={() => setOpen(true)} />
      <CourseSettingsSheet
        course={open && course ? { ...course, lessons: course.lessons.length } : null}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

function Settings({ slug, onDone }: { slug: string; onDone: () => void }) {
  const { data: course, isPending, refetch } = useCourse(slug);
  if (isPending) return <Skeleton className="h-[520px] rounded-xl" />;
  if (!course) return <LoadError message="This course didn’t load." onRetry={() => refetch()} />;
  return <CourseSettings course={course} onDone={onDone} />;
}
