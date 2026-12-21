"use client";

import Link from "next/link";

import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { PlayIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { SectionCard } from "@/shared/ui/page-container";
import PageHeader from "@/shared/ui/page-header";

import { useMyCourse } from "../api";
import { dueLine } from "../format";
import { MY_COURSES, myLessonHref } from "../routes";
import { CertificateButton } from "./my-courses-view";
import { MyLessonsTable } from "./my-lessons-table";
import { ProgressLine } from "./progress-line";

/** One of your courses: how far you are, then every lesson. */
export function MyCourseView({ slug }: { slug: string }) {
  const { data: course, isPending, refetch } = useMyCourse(slug);

  return (
    <>
      <BackButton href={MY_COURSES} label="Back to My learning" className="mb-0" />
      <PageHeader title={course?.title ?? "Course"} description={course?.summary}>
        {course?.hasCertificate ? <CertificateButton slug={slug} /> : null}
      </PageHeader>

      {isPending ? (
        <>
          <Skeleton className="h-24 rounded-[20px]" />
          <Skeleton className="h-[520px] rounded-[20px]" />
        </>
      ) : !course ? (
        <LoadError message="This course didn’t load, or you no longer have it." onRetry={() => refetch()} />
      ) : (
        <>
          <SectionCard className="grid items-center gap-5 md:grid-cols-2 md:gap-10">
            <div className="flex flex-col gap-2">
              <ProgressLine done={course.done} total={course.total} />
              <p className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px]">
                <span className="font-medium text-ink">
                  {course.done} of {course.total} lessons done
                </span>
                <span className={course.status === "late" ? "font-medium text-danger-ink" : "text-ink-2"}>{dueLine(course)}</span>
              </p>
            </div>
            {course.next ? (
              <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
                <div className="min-w-0">
                  <p className="text-[13px] text-ink-3">Next lesson · {course.next.code}</p>
                  <p className="text-[15px] font-semibold leading-snug text-ink">{course.next.title}</p>
                </div>
                <Button asChild>
                  <Link href={myLessonHref(slug, course.next.code)} className="no-underline">
                    <PlayIcon />
                    Start lesson
                  </Link>
                </Button>
              </div>
            ) : null}
          </SectionCard>
          <MyLessonsTable slug={slug} course={course} />
        </>
      )}
    </>
  );
}
