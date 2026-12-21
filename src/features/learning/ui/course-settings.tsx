"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { focusRing } from "@/shared/ui/focus-ring";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

import {
  type Course,
  type StandingAssignment,
  useEndAssignment,
  useSetCertificates,
  useSetOpen,
} from "../api";
import { lessonsLabel, shortDay } from "../format";
import { rulesHref } from "../routes";
import { AssignForm } from "./assign-form";

/** Whether staff can start a course themselves and get a certificate for it, and who's given it. */
export function CourseSettings({
  course,
  onDone,
}: {
  course: Course;
  /** Assigned, or off to another page: closes what this is in. */
  onDone: () => void;
}) {
  const setOpen = useSetOpen();
  const setCertificates = useSetCertificates(course.slug);
  const unfilled = course.lessons.filter((lesson) => lesson.rules === "to_fill").length;
  return (
    <div className="flex flex-col gap-5">
      <div>
        <SettingRow
          label="Open to staff"
          htmlFor="open-to-staff"
          hint="Anyone can start it from My learning, with no due date"
        >
          <Switch
            id="open-to-staff"
            checked={setOpen.isPending ? setOpen.variables.open : course.open}
            onCheckedChange={(open) => setOpen.mutate({ slugs: [course.slug], open })}
          />
        </SettingRow>
        <SettingRow
          label="Give a certificate"
          htmlFor="give-certificate"
          hint="Everyone who finishes can download one"
        >
          <Switch
            id="give-certificate"
            checked={setCertificates.isPending ? setCertificates.variables : course.certificates}
            onCheckedChange={(on) => setCertificates.mutate(on)}
          />
        </SettingRow>
      </div>

      <div className="flex flex-col gap-5 border-t border-line-soft pt-5">
        <h3 className="text-[15px] font-semibold text-ink">Assign this course</h3>
        {unfilled ? (
          <p className="rounded-xl bg-warning-soft px-4 py-3 text-sm leading-relaxed text-warning-ink">
            {lessonsLabel(unfilled)} still {unfilled === 1 ? "needs" : "need"} your company rules. Until then, staff are
            told to ask their manager.{" "}
            <Link
              href={rulesHref(course.slug)}
              onClick={onDone}
              className={cn("rounded-sm font-semibold text-warning-ink underline underline-offset-2", focusRing)}
            >
              Fill them in
            </Link>
          </p>
        ) : null}
        <AssignForm slugs={[course.slug]} suggestedRoles={course.suggestedRoles} onAssigned={onDone} />
        {course.standing.length ? <Standing assignments={course.standing} /> : null}
      </div>
    </div>
  );
}

/** Who keeps getting this course as they join, until HR stops it. */
function Standing({ assignments }: { assignments: StandingAssignment[] }) {
  const end = useEndAssignment();
  return (
    <div className="flex flex-col gap-1 border-t border-line-soft pt-4">
      <h3 className="text-sm font-semibold text-ink">New people get this too</h3>
      <ul className="flex flex-col">
        {assignments.map((assignment) => {
          const who = assignment.audience === "everyone" ? "Everyone" : assignment.roles.join(", ") || "Job roles";
          return (
            <li
              key={assignment.id}
              className="flex items-center justify-between gap-3 border-t border-line-faint py-2.5 first:border-t-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">{who}</p>
                <p className="text-[13px] text-ink-3">
                  {assignment.dueOn ? `By ${shortDay(assignment.dueOn)}` : `Within ${assignment.dueDays} days`}
                </p>
              </div>
              <ConfirmDialog
                title="Stop giving this course to new people?"
                description={`${who}: people who already have it keep it. Anyone who joins later won’t get it.`}
                confirmLabel="Stop"
                onConfirm={async () => {
                  await end.mutateAsync(assignment.id);
                }}
                trigger={
                  <Button variant="ghost" size="sm" aria-label={`Stop for ${who}`}>
                    Stop
                  </Button>
                }
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
