"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { CardLink, DashboardCard } from "@/shared/ui/dashboard-card";

import { isUnfinished, useMyCourses } from "../api";
import { dueLine } from "../format";
import { MY_COURSES, myLessonHref } from "../routes";
import { ProgressLine } from "./progress-line";
import { Cover } from "./slides/slide";

/** On the home page while there's a course to finish: the one due first, and its next lesson. */
export function MyLearningCard({ className }: { className?: string }) {
  const { data } = useMyCourses();
  const unfinished = data?.filter((course) => isUnfinished(course.status)) ?? [];
  const [course] = unfinished;
  if (!course) return null;

  return (
    <DashboardCard
      title="My learning"
      action={<CardLink href={MY_COURSES}>{unfinished.length > 1 ? `All ${unfinished.length} courses` : "Open"}</CardLink>}
      className={cn("gap-4", className)}
    >
      {course.next ? (
        <Cover
          colour={course.colour}
          label={course.next.code}
          title={course.next.title}
          picture={course.picture}
          className="overflow-hidden rounded-xl"
        />
      ) : null}
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-ink">{course.title}</p>
        <ProgressLine done={course.done} total={course.total} />
        <p className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px]">
          <span className="text-ink-2">
            {course.done} of {course.total} lessons
          </span>
          <span className={course.status === "late" ? "font-medium text-danger-ink" : "text-ink-3"}>{dueLine(course)}</span>
        </p>
      </div>
      {course.next ? (
        <Button asChild variant="outline">
          <Link href={myLessonHref(course.slug, course.next.code)} className="no-underline">
            {course.done || course.status === "in_progress" ? "Carry on" : "Start"}
          </Link>
        </Button>
      ) : null}
    </DashboardCard>
  );
}
