"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { focusRing } from "@/shared/ui/focus-ring";
import { PlayIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";

import { type LibraryCourse, useCourse } from "../api";
import { LessonPreview } from "./lesson-preview";
import { PictureThumbnail } from "./slides/slide";

/** A course's lessons in a window. One plays over it, and closing it comes back here. */
export function CourseDialog({ course, onClose }: { course: LibraryCourse | null; onClose: () => void }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const stop = () => setPlaying(null);
  return (
    <>
      <Dialog open={course !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
        <DialogContent className="max-w-2xl">
          {course ? (
            <>
              <DialogHeader>
                <DialogTitle>{course.title}</DialogTitle>
                <DialogDescription>{course.summary}</DialogDescription>
              </DialogHeader>
              <Lessons slug={course.slug} onPlay={setPlaying} />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
      {course && playing ? (
        <LessonPreview
          key={playing}
          slug={course.slug}
          code={playing}
          exit={{ label: "Back to the lessons", onLeave: stop }}
          onFinish={stop}
        />
      ) : null}
    </>
  );
}

function Lessons({ slug, onPlay }: { slug: string; onPlay: (code: string) => void }) {
  const { data: course, isPending, refetch } = useCourse(slug);
  if (isPending) return <Skeleton className="h-[360px] rounded-xl" />;
  if (!course) return <LoadError message="The lessons didn’t load." onRetry={() => refetch()} />;
  return (
    // The list scrolls, not the window: a long course doesn't make it taller.
    <ul aria-label="Lessons" className="-mx-2 max-h-[min(50dvh,360px)] overflow-y-auto overscroll-contain">
      {course.lessons.map((lesson) => (
        <li key={lesson.code} className="border-t border-line-faint first:border-t-0">
          <button
            type="button"
            aria-label={`Play ${lesson.code} ${lesson.title}`}
            onClick={() => onPlay(lesson.code)}
            className={cn("group flex w-full cursor-pointer items-center gap-3.5 rounded-xl p-2 text-left hover:bg-subtle", focusRing, "focus-visible:-outline-offset-2")}
          >
            <PictureThumbnail
              colour={course.colour}
              picture={lesson.picture}
              className="w-[72px] shrink-0 overflow-hidden rounded-md"
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[13px] text-ink-3">{lesson.code}</span>
              <span className="text-[15px] font-semibold leading-snug text-ink">{lesson.title}</span>
            </span>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fill text-ink-2 transition-colors group-hover:bg-primary group-hover:text-white">
              <PlayIcon className="size-[18px]" />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
