"use client";

import { LoadError } from "@/shared/ui/load-error";

import { useLessonPreview } from "../api";
import { LessonPlayer } from "./lesson-player";
import { Stage, type StageExit } from "./slides/stage";
import { StageLoading } from "./slides/stage-loading";

/** A lesson as staff see it, for HR. Answers are marked here, and nothing is recorded. */
export function LessonPreview({
  slug,
  code,
  exit,
  onFinish,
}: {
  slug: string;
  code: string;
  exit: StageExit;
  onFinish: () => void;
}) {
  const { data: lesson, isPending, refetch } = useLessonPreview(slug, code);

  if (isPending) return <StageLoading title={code} exit={exit} />;
  if (!lesson) {
    return (
      <Stage title={code} exit={exit}>
        <div className="m-auto rounded-[20px] bg-white p-6">
          <LoadError message="This lesson didn’t load." onRetry={() => refetch()} />
        </div>
      </Stage>
    );
  }

  return (
    <LessonPlayer
      lesson={{ ...lesson, questions: lesson.questions.map(({ id, ask, options }) => ({ id, ask, options, answered: null })) }}
      onAnswer={async (id, choice) => {
        const question = lesson.questions.find((q) => q.id === id);
        const right = question?.right === choice;
        return { right, text: (right ? question?.why : question?.hint) ?? "" };
      }}
      onFinish={async () => onFinish()}
      exit={exit}
      note="This is a preview, just as staff see it. Nothing is recorded."
    />
  );
}
