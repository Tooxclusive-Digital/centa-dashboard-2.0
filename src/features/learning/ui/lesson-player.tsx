"use client";

import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { focusRing, focusRingOnPanel } from "@/shared/ui/focus-ring";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  CloseIcon,
  GridIcon,
  LockIcon,
  QuestionCircleIcon,
  SpinnerIcon,
} from "@/shared/ui/icons";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import type { AnswerResult, Lesson, LessonQuestion } from "../api";
import css from "./slides/question.module.css";
import { PanelSlide, SlideFrame, slideTitle, SlideView, Thumbnail } from "./slides/slide";
import { barButton, Stage, type StageExit, StageSlide } from "./slides/stage";

type Answer = { choice: number; right: boolean; text: string };

export const stageButton = {
  main: cn(
    "inline-flex h-12 cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-cream px-6 text-[15px] font-semibold text-[#0a1f23] no-underline transition-colors hover:bg-white disabled:pointer-events-none disabled:opacity-40",
    focusRingOnPanel,
  ),
  quiet: cn(
    "inline-flex h-12 cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-white/10 px-5 text-[15px] font-semibold text-cream no-underline transition-colors hover:bg-white/20 disabled:pointer-events-none disabled:opacity-40",
    focusRingOnPanel,
  ),
};

/**
 * A lesson as a slideshow, then its questions. A question has to be right
 * before you go on; a wrong answer gives a hint and another go. The same
 * player shows staff their lesson and HR a preview: they differ in where
 * answers go.
 */
export function LessonPlayer({
  lesson,
  onAnswer,
  onFinish,
  exit,
  note,
}: {
  lesson: Lesson;
  onAnswer: (question: string, choice: number) => Promise<AnswerResult>;
  onFinish: () => Promise<void>;
  /** Back to the course. */
  exit: StageExit;
  /** Above the slides, such as "This is a preview". */
  note?: React.ReactNode;
}) {
  const { slides, questions, course } = lesson;
  const total = slides.length + questions.length;
  const [at, setAt] = useState(0);
  const [all, setAll] = useState(false);
  const [answers, setAnswers] = useState<Record<string, Answer>>(() =>
    Object.fromEntries(
      questions.flatMap((q) => (q.answered ? [[q.id, { choice: q.answered.choice, right: true, text: q.answered.why }]] : [])),
    ),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A new slide is a new page: start it at its title.
  const heading = useRef<HTMLHeadingElement>(null);
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current && !all) heading.current?.focus();
    opened.current = true;
  }, [at, all]);

  const slide = slides[at];
  const question = slide ? null : questions[at - slides.length];
  const locked = Boolean(question && !answers[question.id]?.right);
  const last = at === total - 1;
  /** Slides are open from the start; a question waits for the ones before it. */
  const firstOpen = questions.findIndex((q) => !answers[q.id]?.right);
  const canOpen = (i: number) => i < slides.length || firstOpen === -1 || i - slides.length <= firstOpen;

  const go = (to: number) => {
    setError(null);
    setAt(to);
    setAll(false);
  };

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const choose = (q: LessonQuestion, choice: number) =>
    run(async () => {
      const { right, text } = await onAnswer(q.id, choice);
      setAnswers((before) => ({ ...before, [q.id]: { choice, right, text } }));
    });

  const next = () => {
    if (locked || busy) return;
    if (last) void run(onFinish);
    else go(at + 1);
  };
  const back = () => {
    if (at > 0) go(at - 1);
  };

  /** As in any slideshow. Finishing takes the button, not a key held down too long. */
  const onKeyDown = (event: KeyboardEvent) => {
    if (all || event.altKey || event.ctrlKey || event.metaKey) return;
    const onControl = (event.target as HTMLElement).closest("button, a");
    const forward = event.key === "ArrowRight" || event.key === "PageDown" || (event.key === " " && !onControl);
    const backward = event.key === "ArrowLeft" || event.key === "PageUp";
    if (!forward && !backward) return;
    event.preventDefault();
    if (backward) back();
    else if (!last) next();
  };

  return (
    <Stage
      title={
        <>
          <span className="font-semibold text-cream">{lesson.code}</span> {lesson.title}
          <span className="hidden text-cream/60 md:inline"> · {course.title}</span>
        </>
      }
      exit={exit}
      note={at === 0 ? note : null}
      onKeyDown={onKeyDown}
      onEscape={all ? () => setAll(false) : undefined}
      tools={
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className={barButton}>
          <GridIcon className="size-[17px]" />
          <span className="hidden sm:inline">All slides</span>
          <span className="sr-only sm:hidden">All slides</span>
        </button>
      }
      footer={
        // Together in the middle: the corners are where a support chat button sits.
        <div className="mx-auto flex max-w-[820px] flex-col gap-3">
          {error ? (
            <p role="alert" className="mx-auto rounded-xl bg-danger-soft px-4 py-2.5 text-sm text-danger-ink">
              {error}
            </p>
          ) : null}
          <div className="flex items-center gap-3 sm:gap-5">
            <button type="button" onClick={back} disabled={at === 0} className={stageButton.quiet}>
              <ArrowLeftIcon className="size-[18px]" />
              <span className="max-sm:sr-only">Back</span>
            </button>
            <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <div aria-hidden="true" className="flex w-full gap-1">
                {Array.from({ length: total }, (_, i) => (
                  <span key={i} className={cn("h-1 flex-1 rounded-full", i <= at ? "bg-amber" : "bg-white/18")} />
                ))}
              </div>
              <p className="text-[13px] text-cream/75">
                {at + 1} of {total}
              </p>
            </div>
            <button type="button" onClick={next} disabled={locked || busy} className={stageButton.main}>
              {last ? "Finish lesson" : at === slides.length - 1 ? "Start the questions" : "Next"}
              {busy && last && !locked ? (
                <SpinnerIcon className="size-[18px] animate-spin" />
              ) : (
                <ArrowRightIcon className="size-[18px]" />
              )}
            </button>
          </div>
        </div>
      }
    >
      {all ? (
        <AllSlides lesson={lesson} at={at} canOpen={canOpen} onOpen={go} />
      ) : (
        <StageSlide key={at}>
          <SlideFrame colour={course.colour}>
            {slide ? <SlideView slide={slide} code={lesson.code} heading={heading} /> : null}
            {question ? (
              <PanelSlide
                long
                tone="ground"
                title={question.ask}
                line={`Question ${at - slides.length + 1} of ${questions.length}`}
                mark={<QuestionCircleIcon strokeWidth={2} />}
                heading={heading}
              >
                <Question question={question} answer={answers[question.id]} busy={busy} onChoose={(i) => choose(question, i)} />
              </PanelSlide>
            ) : null}
          </SlideFrame>
        </StageSlide>
      )}
    </Stage>
  );
}

/** Every slide at once, to jump to one. */
function AllSlides({
  lesson,
  at,
  canOpen,
  onOpen,
}: {
  lesson: Lesson;
  at: number;
  canOpen: (i: number) => boolean;
  onOpen: (i: number) => void;
}) {
  const { slides, questions, course, code } = lesson;
  const tile = (i: number) =>
    cn(
      "block w-full cursor-pointer overflow-hidden rounded-xl transition-shadow disabled:cursor-default",
      i === at ? "shadow-[0_0_0_4px_var(--color-amber)]" : "hover:shadow-[0_0_0_4px_rgba(255,255,255,0.35)]",
      focusRingOnPanel,
    );
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 sm:px-6">
      <ol className="mx-auto grid max-w-[1500px] grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-3 xl:grid-cols-4">
        {slides.map((slide, i) => (
          <li key={i} className="flex flex-col gap-2">
            <button
              type="button"
              aria-label={`Slide ${i + 1}: ${slideTitle(slide)}`}
              aria-current={i === at ? "true" : undefined}
              onClick={() => onOpen(i)}
              className={tile(i)}
            >
              <Thumbnail slide={slide} code={code} colour={course.colour} />
            </button>
            <span aria-hidden="true" className="truncate text-[12.5px] text-cream/75">
              {i + 1}. {slideTitle(slide)}
            </span>
          </li>
        ))}
        {questions.map((question, n) => {
          const i = slides.length + n;
          return (
            <li key={question.id} className="flex flex-col gap-2">
              <button
                type="button"
                aria-current={i === at ? "true" : undefined}
                disabled={!canOpen(i)}
                onClick={() => onOpen(i)}
                className={cn(tile(i), "flex aspect-video items-center justify-center gap-2.5 bg-white/10 text-[15px] font-semibold text-cream disabled:text-cream/50")}
              >
                {canOpen(i) ? <QuestionCircleIcon className="size-5" /> : <LockIcon className="size-[18px]" />}
                Question {n + 1}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Question({
  question,
  answer,
  busy,
  onChoose,
}: {
  question: LessonQuestion;
  answer?: Answer;
  busy: boolean;
  onChoose: (choice: number) => void;
}) {
  const done = Boolean(answer?.right);
  return (
    <>
      <ul aria-label="Answers" className={css.answers}>
        {question.options.map((option, i) => {
          const picked = answer?.choice === i;
          const right = picked && answer?.right;
          const wrong = picked && !answer?.right;
          return (
            <li key={option}>
              <button
                type="button"
                aria-pressed={picked}
                disabled={busy || done}
                onClick={() => onChoose(i)}
                className={cn(css.answer, right && css.right, wrong && css.wrong, done && !right && css.off, focusRing)}
              >
                <span>{option}</span>
                {right ? <CheckIcon strokeWidth={2.6} /> : null}
                {wrong ? <CloseIcon strokeWidth={2.6} /> : null}
              </button>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite">
        {answer ? (
          <p className={cn(css.says, answer.right ? css.saysRight : css.saysWrong)}>
            <strong>{answer.right ? "Right. " : "Not quite. "}</strong>
            {answer.text}
            {answer.right ? null : " Try again."}
          </p>
        ) : null}
      </div>
    </>
  );
}
