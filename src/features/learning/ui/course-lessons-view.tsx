"use client";

import { useState } from "react";

import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { useCourse } from "../api";
import { CourseLessonsTable } from "./course-lessons-table";
import { LessonPreview } from "./lesson-preview";

/** A course's lessons. One plays over the page, and closing it comes back here. */
export function CourseLessonsView({ slug }: { slug: string }) {
  const { data: course, isPending, refetch } = useCourse(slug);
  const [playing, setPlaying] = useState<string | null>(null);
  const stop = () => setPlaying(null);

  return (
    <>
      <PageHeader title="Lessons" description={course?.summary} />
      {isPending ? (
        <Skeleton className="h-[520px] rounded-[20px]" />
      ) : !course ? (
        <LoadError message="This course didn’t load." onRetry={() => refetch()} />
      ) : (
        <CourseLessonsTable course={course} onPlay={setPlaying} />
      )}
      {playing ? (
        <LessonPreview
          key={playing}
          slug={slug}
          code={playing}
          exit={{ label: "Back to the lessons", onLeave: stop }}
          onFinish={stop}
        />
      ) : null}
    </>
  );
}
