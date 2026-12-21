"use client";

import Link from "next/link";
import { useState } from "react";

import { CheckIcon, GraduationCapIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";

import { type CourseColour, type FinishResult, type MyLesson, useLessonActions, useMyLesson } from "../api";
import { myCourseHref, myLessonHref } from "../routes";
import { LessonPlayer, stageButton } from "./lesson-player";
import { CertificateButton } from "./my-courses-view";
import { DoneSlide } from "./slides/done-slide";
import { SlideFrame } from "./slides/slide";
import { Stage, StageSlide } from "./slides/stage";
import { StageLoading } from "./slides/stage-loading";

/** Taking a lesson. */
export function MyLessonView({ slug, code }: { slug: string; code: string }) {
  const { data: lesson, isPending, refetch } = useMyLesson(slug, code);
  const { answer, finish } = useLessonActions(slug, code);
  const [result, setResult] = useState<FinishResult | null>(null);
  const course = { href: myCourseHref(slug), label: "Back to the course" };

  if (isPending) return <StageLoading title={code} exit={course} />;
  if (!lesson) {
    return <LoadError message="This lesson didn’t load, or you no longer have the course." onRetry={() => refetch()} />;
  }
  if (result) return <LessonDone lesson={lesson} result={result} exit={course} />;

  return (
    <LessonPlayer
      lesson={lesson}
      onAnswer={answer}
      onFinish={async () => setResult(await finish())}
      exit={course}
      note={
        lesson.changed
          ? "This lesson has changed since you did it, so please go through it again."
          : lesson.done
            ? "You’ve done this lesson. Going over it again doesn’t change your results."
            : null
      }
    />
  );
}

function LessonDone({
  lesson,
  result,
  exit,
}: {
  lesson: MyLesson;
  result: FinishResult;
  exit: { href: string; label: string };
}) {
  const { finishedNow, next } = result;
  const colour: CourseColour = lesson.course.colour;

  return (
    <Stage
      title={lesson.course.title}
      exit={exit}
      footer={
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href={exit.href} className={stageButton.quiet}>
            {exit.label}
          </Link>
          {result.status === "finished" && result.hasCertificate ? (
            <CertificateButton slug={result.slug} className={stageButton.main} />
          ) : null}
          {next ? (
            <Link href={myLessonHref(result.slug, next.code)} className={stageButton.main}>
              Next lesson
            </Link>
          ) : null}
        </div>
      }
    >
      <StageSlide>
        <SlideFrame colour={colour}>
          <DoneSlide
            mark={finishedNow ? <GraduationCapIcon strokeWidth={1.8} /> : <CheckIcon strokeWidth={2.6} />}
            title={finishedNow ? "You’ve finished the course" : "Lesson done"}
            line={
              finishedNow
                ? `That was the last lesson of ${result.title}.${result.hasCertificate ? " Your certificate is ready." : ""}`
                : lesson.title
            }
            done={result.done}
            total={result.total}
            next={next ? { ...next, colour, picture: result.picture } : null}
          />
        </SlideFrame>
      </StageSlide>
    </Stage>
  );
}
