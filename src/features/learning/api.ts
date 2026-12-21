"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import { coursesLabel, peopleLabel } from "./format";
import type { Picture } from "./picture";

export type LearningStatus = "finished" | "changed" | "late" | "in_progress" | "not_started";

// --- Lessons ---------------------------------------------------------------

/** The ground a course's covers and first slides sit on. */
export type CourseColour = "teal" | "blue" | "plum" | "green" | "clay" | "indigo";

/** A piece of a company rule: our words, or a blank with what the company wrote. */
export type RulePart = { text: string } | { key: string; label: string; example: string; value: string | null };

export type Slide =
  | {
      kind: "intro";
      title: string;
      text: string;
      when: string;
      /** Who, where, how long, and so on. */
      facts: { label: string; value: string }[];
      /** The stages this moves through, and the one it leads to. */
      flow: { stages: string[]; to: string } | null;
      picture: Picture;
    }
  | { kind: "before"; items: string[]; note: { title: string; text: string } | null }
  | {
      kind: "step";
      step: number;
      steps: number;
      title: string;
      /** Numbered, as the marks on the picture are. */
      points: string[];
      picture: Picture;
      tip: string | null;
      careful: string | null;
    }
  | { kind: "never"; items: string[] }
  | { kind: "trouble"; items: { problem: string; fix: string }[] }
  /** What to take away: a rule to say out loud, and something to try today. */
  | { kind: "remember"; rule: string; turn: string }
  | { kind: "rules"; lines: RulePart[][]; missing: boolean };

export type LessonQuestion = {
  id: string;
  ask: string;
  options: string[];
  /** Already answered right, to pick up where they left off. */
  answered: { choice: number; why: string } | null;
};

export type Lesson = {
  course: { slug: string; title: string; colour: CourseColour };
  code: string;
  title: string;
  slides: Slide[];
  questions: LessonQuestion[];
};

export type MyLesson = Lesson & { done: boolean; changed: boolean };

/** HR's preview: the same lesson, with the answers in it. */
export type LessonPreview = Omit<Lesson, "questions"> & {
  questions: { id: string; ask: string; options: string[]; right: number; why: string; hint: string }[];
};

export type AnswerResult = { right: boolean; text: string };

// --- Your own courses ------------------------------------------------------

export type MyCourse = {
  slug: string;
  title: string;
  summary: string;
  colour: CourseColour;
  /** From the next lesson, or one that stands for the course. */
  picture: Picture;
  status: LearningStatus;
  done: number;
  total: number;
  changed: number;
  /** They picked it from the courses open to staff, so it has no due date. */
  selfAssigned: boolean;
  dueOn: string | null;
  completedAt: string | null;
  hasCertificate: boolean;
  next: { code: string; title: string } | null;
};

/** A course HR has opened to staff, that they don't have yet. */
export type OpenCourse = {
  slug: string;
  title: string;
  category: string;
  summary: string;
  colour: CourseColour;
  /** From its first lesson. */
  picture: Picture;
  lessons: number;
  first: { code: string; title: string };
};

export type MyCourseDetail = MyCourse & {
  lessons: { code: string; title: string; when: string; picture: Picture; done: boolean; changed: boolean }[];
};

export type FinishResult = MyCourse & { finishedNow: boolean };

// --- Running Learn ---------------------------------------------------------

export type LibraryCourse = {
  slug: string;
  title: string;
  category: string;
  summary: string;
  audience: string;
  addedOn: string;
  colour: CourseColour;
  lessons: number;
  /** Staff can start it themselves. */
  open: boolean;
  /** People their company gave it to; the ones who picked it are counted apart. */
  assigned: number;
  selfAssigned: number;
  finished: number;
  late: number;
  rulesToFill: number;
};

export type StandingAssignment = {
  id: string;
  audience: "everyone" | "roles";
  roles: string[];
  dueDays: number | null;
  dueOn: string | null;
  createdAt: string;
};

export type Course = {
  slug: string;
  title: string;
  category: string;
  summary: string;
  audience: string;
  colour: CourseColour;
  suggestedRoles: string[];
  open: boolean;
  /** Finishing it earns a certificate. */
  certificates: boolean;
  standing: StandingAssignment[];
  lessons: { code: string; title: string; when: string; picture: Picture; rules: "none" | "filled" | "to_fill" }[];
};

export type Audience = { everyone: number; roles: { id: string; title: string; people: number }[] };

export type AssignInput = {
  audience: "everyone" | "roles" | "people";
  jobRoleIds?: string[];
  employeeIds?: string[];
  dueDays?: number;
  dueOn?: string;
  remind: boolean;
  askAgain: boolean;
};

export type LessonRules = { code: string; title: string; filled: boolean; lines: RulePart[][] };

export type CoursePerson = {
  employeeId: string;
  name: string;
  avatarUrl: string | null;
  jobRole: string | null;
  department: string | null;
  status: LearningStatus;
  done: number;
  total: number;
  answered: number;
  rightFirstTime: number;
  assignedOn: string;
  selfAssigned: boolean;
  dueOn: string | null;
  completedAt: string | null;
  hasCertificate: boolean;
  remindedToday: boolean;
};

export type CoursePeople = {
  people: CoursePerson[];
  missed: { code: string; ask: string; answered: number; wrong: number }[];
};

export type CompletionRow = CoursePerson & { course: { slug: string; title: string } };

// ---------------------------------------------------------------------------

export const learningKeys = {
  all: ["learning"] as const,
  mine: ["learning", "my"] as const,
  myCourse: (slug: string) => ["learning", "my", slug] as const,
  myLesson: (slug: string, code: string) => ["learning", "my", slug, code] as const,
  open: ["learning", "open"] as const,
  library: ["learning", "library"] as const,
  completion: ["learning", "completion"] as const,
  course: (slug: string) => ["learning", "course", slug] as const,
  audience: ["learning", "audience"] as const,
  rules: (slug: string) => ["learning", "rules", slug] as const,
  people: (slug: string) => ["learning", "people", slug] as const,
  preview: (slug: string, code: string) => ["learning", "preview", slug, code] as const,
};

/** Whether someone has a course with something left to do. */
export const isUnfinished = (status: LearningStatus) => status !== "finished";

function useLearningClient() {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  return { axios, enabled: Boolean(session?.backendTokens?.accessToken) };
}

function useLearningQuery<T>(queryKey: readonly unknown[], path: string, options: { fresh?: boolean } = {}) {
  const { axios, enabled } = useLearningClient();
  return useQuery({
    queryKey,
    enabled,
    retry: false,
    // A lesson is read as it was opened; one that changed is marked on the server.
    ...(options.fresh ? { gcTime: 0, staleTime: Infinity, refetchOnWindowFocus: false } : {}),
    queryFn: async () => (await axios.get(`/api/learning${path}`)).data.data as T,
  });
}

const at = (slug: string) => encodeURIComponent(slug);

export const useMyCourses = () => useLearningQuery<MyCourse[]>(learningKeys.mine, "/my");
export const useOpenCourses = () => useLearningQuery<OpenCourse[]>(learningKeys.open, "/my/open");
export const useMyCourse = (slug: string) =>
  useLearningQuery<MyCourseDetail>(learningKeys.myCourse(slug), `/my/${at(slug)}`);
export const useMyLesson = (slug: string, code: string) =>
  useLearningQuery<MyLesson>(learningKeys.myLesson(slug, code), `/my/${at(slug)}/lessons/${at(code)}`, { fresh: true });

export const useLibrary = () => useLearningQuery<LibraryCourse[]>(learningKeys.library, "/courses");
export const useCourse = (slug: string) =>
  useLearningQuery<Course>(learningKeys.course(slug), `/courses/${at(slug)}`);
export const useAudience = () => useLearningQuery<Audience>(learningKeys.audience, "/audience");
export const useCourseRules = (slug: string) =>
  useLearningQuery<LessonRules[]>(learningKeys.rules(slug), `/courses/${at(slug)}/rules`);
export const useCoursePeople = (slug: string) =>
  useLearningQuery<CoursePeople>(learningKeys.people(slug), `/courses/${at(slug)}/people`);
/** Everyone on every course. */
export const useCompletion = () => useLearningQuery<CompletionRow[]>(learningKeys.completion, "/report");
export const useLessonPreview = (slug: string, code: string) =>
  useLearningQuery<LessonPreview>(learningKeys.preview(slug, code), `/courses/${at(slug)}/lessons/${at(code)}`);

/** A change to Learn: refreshes every list it could show up in, and says so if it fails. */
function useLearningMutation<TInput, TResult>(
  send: (axios: ReturnType<typeof useAxiosAuth>, input: TInput) => Promise<TResult>,
  onSuccess?: (result: TResult, input: TInput) => void,
) {
  const { axios } = useLearningClient();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: TInput) => send(axios, input),
    onSuccess: (result, input) => {
      onSuccess?.(result, input);
      return qc.invalidateQueries({ queryKey: learningKeys.all });
    },
    onError: (error) => {
      toast.error(extractErrorMessage(error));
      // Some of it may have gone through.
      return qc.invalidateQueries({ queryKey: learningKeys.all });
    },
  });
}

/** Answers and finishing report their own errors in the lesson. */
export function useLessonActions(slug: string, code: string) {
  const { axios } = useLearningClient();
  const qc = useQueryClient();
  const path = `/api/learning/my/${at(slug)}/lessons/${at(code)}`;
  return {
    answer: async (question: string, choice: number) =>
      (await axios.post(`${path}/answers`, { question, choice })).data.data as AnswerResult,
    finish: async () => {
      const result = (await axios.post(`${path}/finish`)).data.data as FinishResult;
      // Not this lesson: it stays as it is on its last page.
      void qc.invalidateQueries({ queryKey: learningKeys.mine, exact: true });
      void qc.invalidateQueries({ queryKey: learningKeys.myCourse(slug), exact: true });
      return result;
    },
  };
}

/** Staff put themselves on a course that's open to them. */
export function useStartCourse(onStarted: (slug: string) => void) {
  return useLearningMutation(
    async (axios, slug: string) => (await axios.post(`/api/learning/my/${at(slug)}`)).data.data as MyCourse,
    (_course, slug) => onStarted(slug),
  );
}

/** Lets staff start courses themselves, or stops that. */
export function useSetOpen() {
  return useLearningMutation(
    (axios, { slugs, open }: { slugs: string[]; open: boolean }) =>
      Promise.all(slugs.map((slug) => axios.put(`/api/learning/courses/${at(slug)}/open`, { open }))),
    (_result, { slugs, open }) => {
      const what = slugs.length > 1 ? `${coursesLabel(slugs.length)} ` : "";
      const line = open
        ? `open to staff. They’ll find ${what ? "them" : "it"} in My learning`
        : `closed to staff. Anyone who has started keeps ${what ? "them" : "it"}`;
      toast.success(what ? what + line : line[0].toUpperCase() + line.slice(1));
    },
  );
}

/** Whether finishing a course earns a certificate. */
export function useSetCertificates(slug: string) {
  return useLearningMutation(
    (axios, on: boolean) => axios.put(`/api/learning/courses/${at(slug)}/certificates`, { on }),
    (_result, on) =>
      toast.success(
        on ? "Certificates are on. Anyone who has finished has one" : "Certificates are off. Anyone who has one keeps it",
      ),
  );
}

/** Gives one course or several to the same people. */
export function useAssignCourses(slugs: string[]) {
  const several = slugs.length > 1;
  const them = several ? "them" : "it";
  return useLearningMutation(
    async (axios, input: AssignInput) =>
      (await axios.post("/api/learning/assignments", { slugs, ...input })).data.data as {
        /** People, however many of the courses they were given. */
        assigned: number;
        already: number;
      },
    ({ assigned, already }) => {
      const had = already ? ` ${peopleLabel(already)} already had ${them}.` : "";
      const what = several ? `${coursesLabel(slugs.length)} ` : "";
      if (assigned) toast.success(`Assigned ${what}to ${peopleLabel(assigned)}.${had}`);
      else if (already) toast.info(`Everyone you chose already has ${several ? "these courses" : "this course"}.`);
      else toast.info(`Nobody matches yet. People get ${them} when they do.`);
    },
  );
}

export function useEndAssignment() {
  return useLearningMutation(
    async (axios, id: string) => (await axios.delete(`/api/learning/assignments/${id}`)).data.data as unknown,
    () => toast.success("New people won’t get this course any more"),
  );
}

export function useSaveRules(slug: string) {
  return useLearningMutation(
    async (axios, lessons: { code: string; values: Record<string, string> }[]) =>
      (await axios.put(`/api/learning/courses/${at(slug)}/rules`, { lessons })).data.data as { changed: string[] },
    ({ changed }) => toast.success(changed.length ? "Company rules saved" : "Nothing had changed"),
  );
}

export function useRemind(slug: string) {
  return useLearningMutation(
    async (axios, employeeIds: string[] | undefined) =>
      (await axios.post(`/api/learning/courses/${at(slug)}/remind`, { employeeIds })).data.data as { reminded: number },
    ({ reminded }) => toast.success(`Reminded ${peopleLabel(reminded)}`),
  );
}

export function useTakeOffCourse(slug: string) {
  return useLearningMutation(
    async (axios, person: { employeeId: string; name: string }) =>
      (await axios.delete(`/api/learning/courses/${at(slug)}/people/${person.employeeId}`)).data.data as unknown,
    (_result, { name }) => toast.success(`${name} is off this course`),
  );
}

export function useSuggestCourse() {
  return useLearningMutation(
    async (axios, message: string) =>
      (await axios.post("/api/learning/suggestions", { message })).data.data as unknown,
    () => toast.success("Sent. Thank you, we read every one"),
  );
}

/** Saves certificates as a PDF: your own, one person's, or everyone's. */
export function useCertificateDownload() {
  const { axios } = useLearningClient();
  return useMutation({
    mutationFn: async ({ slug, mine, employeeId }: { slug: string; mine?: boolean; employeeId?: string }) => {
      const path = mine ? `/api/learning/my/${at(slug)}/certificate` : `/api/learning/courses/${at(slug)}/certificates`;
      const response = await axios.get(path, { params: employeeId ? { employeeId } : {}, responseType: "blob" });
      const url = URL.createObjectURL(response.data as Blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = mine || employeeId ? `certificate-${slug}.pdf` : `certificates-${slug}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    },
    onError: () => toast.error("The certificate didn’t download. Try again."),
  });
}
