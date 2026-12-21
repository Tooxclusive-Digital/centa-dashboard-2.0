"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { ArrowDownIcon, GraduationCapIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { SectionCard } from "@/shared/ui/page-container";
import PageHeader from "@/shared/ui/page-header";
import { StatusBadge } from "@/shared/ui/status-badge";

import { type MyCourse, useCertificateDownload, useMyCourses, useOpenCourses } from "../api";
import { lessonsLabel, shortDay, STATUS_LABEL, STATUS_TONE } from "../format";
import { myCourseHref } from "../routes";
import { COURSE_GRID, OpenCourses } from "./open-courses";
import { ProgressLine } from "./progress-line";
import { Cover } from "./slides/slide";

/** The courses someone has, then the ones they can start themselves. */
export function MyCoursesView() {
  const { data: mine, isPending, refetch } = useMyCourses();
  const open = useOpenCourses();

  return (
    <>
      <PageHeader title="Courses" />
      {isPending || (mine?.length === 0 && open.isPending) ? (
        <div className={COURSE_GRID}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[290px] rounded-[20px]" />
          ))}
        </div>
      ) : !mine ? (
        <LoadError message="Your courses didn’t load." onRetry={() => refetch()} />
      ) : mine.length ? (
        <ul className={COURSE_GRID}>
          {mine.map((course) => (
            <li key={course.slug} className="flex">
              <CourseCard course={course} />
            </li>
          ))}
        </ul>
      ) : open.data?.length ? null : (
        <NoCourses />
      )}
      {open.isError ? (
        <LoadError message="The courses you can take didn’t load." onRetry={() => open.refetch()} />
      ) : open.data?.length ? (
        <OpenCourses courses={open.data} />
      ) : null}
    </>
  );
}

export function NoCourses() {
  return (
    <SectionCard className="flex flex-col items-center px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <GraduationCapIcon className="size-6" />
      </span>
      <h2 className="mt-4 font-display text-lg font-semibold text-ink">No courses yet</h2>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-2">
        When your company gives you a course, it shows here and you get a notification.
      </p>
    </SectionCard>
  );
}

/** What's left to say about a course: when it's due, or when it was finished. */
function dateRow(course: MyCourse): [string, string] {
  if (course.status === "finished") return ["Finished", course.completedAt ? shortDay(course.completedAt) : "Yes"];
  if (course.status === "changed") {
    return course.changed ? ["Changed", lessonsLabel(course.changed)] : ["New", lessonsLabel(course.total - course.done)];
  }
  return ["Due date", course.dueOn ? shortDay(course.dueOn) : "None"];
}

/** Small enough for four in a row. The whole card opens the course. */
function CourseCard({ course }: { course: MyCourse }) {
  const [dateLabel, date] = dateRow(course);
  return (
    <SectionCard
      as="div"
      className="relative flex w-full flex-col overflow-hidden p-0 transition-shadow hover:shadow-[0_8px_24px_rgba(20,33,43,0.12)] sm:p-0"
    >
      <Cover
        colour={course.colour}
        label={course.next?.code ?? lessonsLabel(course.total)}
        title={course.next?.title ?? course.title}
        picture={course.picture}
      />
      <StatusBadge
        status={STATUS_TONE[course.status]}
        label={STATUS_LABEL[course.status]}
        className="absolute right-2.5 top-2.5 normal-case shadow-sm"
      />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h2 className="text-base font-semibold leading-snug text-ink">
          <Link
            href={myCourseHref(course.slug)}
            className={cn("rounded-sm no-underline before:absolute before:inset-0 hover:underline", focusRing)}
          >
            {course.title}
          </Link>
        </h2>
        <div className="mt-auto flex flex-col gap-3">
          <ProgressLine done={course.done} total={course.total} />
          <dl className="flex flex-col gap-1.5 text-[13px]">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-3">Lessons</dt>
              <dd className="font-medium text-ink">
                {course.done} of {course.total}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-ink-3">{dateLabel}</dt>
              <dd className={cn("font-medium", course.status === "late" ? "text-danger-ink" : "text-ink")}>{date}</dd>
            </div>
          </dl>
        </div>
      </div>
    </SectionCard>
  );
}

/** Your own certificate, as a PDF. */
export function CertificateButton({ slug, className }: { slug: string; className?: string }) {
  const download = useCertificateDownload();
  return (
    <Button variant="outline" className={className} isLoading={download.isPending} onClick={() => download.mutate({ slug, mine: true })}>
      {download.isPending ? null : <ArrowDownIcon />}
      Certificate
    </Button>
  );
}
