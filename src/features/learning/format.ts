import { format, parseISO } from "date-fns";

import type { LearningStatus, MyCourse } from "./api";

/** "4 Jan", or "4 Jan 2027" in another year. */
export function shortDay(date: string, now = new Date()) {
  const day = parseISO(date);
  return format(day, day.getFullYear() === now.getFullYear() ? "d MMM" : "d MMM yyyy");
}

/** A table column sorted by due date. Ones with no date go last, whichever way. */
export const DUE_COLUMN = {
  id: "dueOn",
  accessorFn: ({ dueOn }: { dueOn: string | null }) => dueOn ?? undefined,
  sortUndefined: "last",
} as const;

export const lessonsLabel = (n: number) => `${n} ${n === 1 ? "lesson" : "lessons"}`;

/** Every category there's a course in, A to Z. */
export const categoriesOf = (courses: { category: string }[]) =>
  [...new Set(courses.map((course) => course.category))].sort((a, b) => a.localeCompare(b));

export const coursesLabel = (n: number) => `${n} ${n === 1 ? "course" : "courses"}`;

export const peopleLabel = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

export const STATUS_LABEL: Record<LearningStatus, string> = {
  finished: "Finished",
  changed: "To redo",
  late: "Late",
  in_progress: "In progress",
  not_started: "Not started",
};

/** Colours for StatusBadge, which has its own names. */
export const STATUS_TONE = {
  finished: "completed",
  changed: "pending",
  late: "overdue",
  in_progress: "assigned",
  not_started: "not_started",
} as const satisfies Record<LearningStatus, string>;

/** What someone reads under their own course. */
export function dueLine(course: Pick<MyCourse, "status" | "dueOn" | "changed" | "completedAt">) {
  if (course.status === "finished") {
    return course.completedAt ? `Finished ${shortDay(course.completedAt)}` : "Finished";
  }
  if (course.status === "changed") {
    if (!course.changed) return "There’s a new lesson.";
    return `${lessonsLabel(course.changed)} changed. Please do ${course.changed === 1 ? "it" : "them"} again.`;
  }
  if (!course.dueOn) return "No due date";
  if (course.status === "late") return `Late. It was due on ${shortDay(course.dueOn)}`;
  return `Finish by ${shortDay(course.dueOn)}`;
}
