"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { CheckIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { SectionCard } from "@/shared/ui/page-container";
import PageHeader from "@/shared/ui/page-header";

import { type LessonRules, type RulePart, useCourseRules, useSaveRules } from "../api";
import { RulesSlide } from "./lesson-slides";

/** What's typed and not saved, by lesson and then by blank. */
type Edits = Record<string, Record<string, string>>;

/** The API keeps up to this many characters in a blank. */
const MAX_VALUE = 120;

const blanksOf = (lesson: LessonRules) =>
  lesson.lines.flat().filter((part): part is Exclude<RulePart, { text: string }> => "key" in part);

/** A lesson's rules with what's typed in them. */
function withEdits(lesson: LessonRules, edits: Edits): RulePart[][] {
  const typed = edits[lesson.code] ?? {};
  return lesson.lines.map((parts) =>
    parts.map((part) => ("key" in part && part.key in typed ? { ...part, value: typed[part.key].trim() || null } : part)),
  );
}

const missing = (lines: RulePart[][]) => lines.flat().some((part) => "key" in part && !part.value);

/**
 * We write the steps; the company fills in the blanks. Everything typed is
 * saved together, because each change asks the people who did that lesson to
 * do it again.
 */
export function CourseRulesView({ slug }: { slug: string }) {
  const { data: lessons, isPending, refetch } = useCourseRules(slug);
  const save = useSaveRules(slug);
  const [edits, setEdits] = useState<Edits>({});
  const [shown, setShown] = useState<string | null>(null);
  const dirty = Object.keys(edits).length > 0;

  // A closed tab would lose them.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // "To fill in" on the Lessons tab opens the lesson it was beside.
  useEffect(() => {
    if (!lessons) return;
    const code = decodeURIComponent(window.location.hash.slice(1));
    if (!lessons.some((lesson) => lesson.code === code)) return;
    setShown(code);
    document.getElementById(code)?.scrollIntoView({ block: "start" });
    // Only when the page opens, not after each save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(lessons)]);

  const type = (lesson: LessonRules, key: string, value: string) =>
    setEdits((before) => {
      const saved = blanksOf(lesson).find((part) => part.key === key)?.value ?? "";
      const forLesson = { ...before[lesson.code], [key]: value };
      if (value === saved) delete forLesson[key];
      const next = { ...before, [lesson.code]: forLesson };
      if (!Object.keys(forLesson).length) delete next[lesson.code];
      return next;
    });

  const submit = () => {
    const sent = edits;
    const changed = (lessons ?? []).filter((lesson) => sent[lesson.code]);
    save.mutate(
      changed.map((lesson) => ({
        code: lesson.code,
        values: Object.fromEntries(
          blanksOf(lesson).map((part) => [part.key, sent[lesson.code][part.key] ?? part.value ?? ""]),
        ),
      })),
      // Anything typed while it was saving stays.
      { onSuccess: () => setEdits((now) => (now === sent ? {} : now)) },
    );
  };

  const filled = lessons?.filter((lesson) => lesson.filled).length ?? 0;
  const preview = lessons?.find((lesson) => lesson.code === shown) ?? lessons?.[0];

  return (
    <>
      <PageHeader
        title="Company rules"
        description="We write the steps. You fill in the blanks, in your own words, and staff see them in the lesson."
      >
        <Button onClick={submit} disabled={!dirty} isLoading={save.isPending}>
          Save rules
        </Button>
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[560px] rounded-[20px]" />
      ) : !lessons ? (
        <LoadError message="The company rules didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <SectionCard className="p-0 sm:p-0">
            <div className="px-5 pb-4 pt-5 sm:px-6">
              <h2 className="text-base font-semibold text-ink">
                {filled} of {lessons.length} lessons filled in
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-3">
                When you change a rule, only the lesson it belongs to is marked as changed.
              </p>
            </div>
            <ul>
              {lessons.map((lesson) => (
                <li
                  key={lesson.code}
                  id={lesson.code}
                  className="scroll-mt-24 border-t border-line-soft px-5 py-5 sm:px-6"
                  onFocus={() => setShown(lesson.code)}
                >
                  <h3 className="flex items-baseline gap-2.5 text-[15px] font-semibold text-ink">
                    <span className="text-[13px] font-medium text-ink-3">{lesson.code}</span>
                    <span className="min-w-0 flex-1">{lesson.title}</span>
                    {missing(withEdits(lesson, edits)) ? null : (
                      <CheckIcon aria-label="Filled in" className="size-4 shrink-0 self-center text-success-ink" strokeWidth={2.4} />
                    )}
                  </h3>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {lesson.lines.map((parts, i) => (
                      <p key={i} className="text-[15px] leading-[2.6] text-ink-2">
                        {parts.map((part, j) =>
                          "text" in part ? (
                            part.text
                          ) : (
                            <Blank
                              key={j}
                              part={part}
                              value={edits[lesson.code]?.[part.key] ?? part.value ?? ""}
                              onChange={(value) => type(lesson, part.key, value)}
                            />
                          ),
                        )}
                      </p>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>

          {preview ? (
            <SectionCard className="flex flex-col gap-4 xl:sticky xl:top-6">
              <h2 className="text-base font-semibold text-ink">How staff see it</h2>
              <div className="flex flex-col gap-4 rounded-2xl border border-line-soft bg-surface p-5">
                <p className="text-xs font-medium text-ink-3">
                  {preview.code} {preview.title}
                </p>
                <p className="font-display text-xl font-semibold tracking-[-0.02em] text-ink">Our company’s rules</p>
                <RulesSlide lines={withEdits(preview, edits)} missing={missing(withEdits(preview, edits))} />
              </div>
            </SectionCard>
          ) : null}
        </div>
      )}
    </>
  );
}

function Blank({
  part,
  value,
  onChange,
}: {
  part: Exclude<RulePart, { text: string }>;
  value: string;
  onChange: (value: string) => void;
}) {
  const hint = `e.g. ${part.example}`;
  return (
    <input
      type="text"
      aria-label={part.label}
      value={value}
      placeholder={hint}
      maxLength={MAX_VALUE}
      size={Math.min(Math.max((value || hint).length, 6), 32)}
      onChange={(event) => onChange(event.target.value)}
      className={cn(
        "mx-0.5 inline-block h-9 max-w-full rounded-[10px] border-[1.5px] bg-white px-2.5 text-[15px] font-medium leading-normal text-ink outline-none placeholder:font-normal placeholder:text-ink-4 focus:border-primary",
        value.trim() ? "border-line" : "border-dashed border-warning-ink/50",
      )}
    />
  );
}
