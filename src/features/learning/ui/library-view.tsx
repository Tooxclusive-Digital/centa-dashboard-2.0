"use client";

import Link from "next/link";

import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { ChartIcon, CheckCircleIcon, ClockIcon, TargetIcon, UsersIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { StatTile } from "@/shared/ui/stat-tile";

import { useCompletion, useLibrary } from "../api";
import { peopleLabel } from "../format";
import { COMPLETION_REPORT } from "../routes";
import { LibraryTable } from "./library-table";
import { SuggestCourseDialog } from "./suggest-course-dialog";

const STATS = "grid grid-cols-2 gap-4 lg:grid-cols-4";

/** Learn: every course Centa makes, and how each is going here. */
export function LibraryView() {
  const { data: courses, isPending, refetch } = useLibrary();

  return (
    <>
      <PageHeader
        title="Learn"
        description="Short courses made by Centa. Assign them to your people and see who has finished."
      >
        <SuggestCourseDialog />
        <Button asChild variant="outline">
          <Link href={COMPLETION_REPORT} className="no-underline">
            <ChartIcon />
            Completion report
          </Link>
        </Button>
      </PageHeader>

      <LearningStats />

      {isPending ? (
        <Skeleton className="h-96 rounded-[20px]" />
      ) : !courses ? (
        <LoadError message="The courses didn’t load." onRetry={() => refetch()} />
      ) : (
        <LibraryTable courses={courses} />
      )}
    </>
  );
}

const number = (n: number) => n.toLocaleString("en-GB");

/** How learning is going across the company, from everyone on every course. */
function LearningStats() {
  const { data, isPending } = useCompletion();
  if (isPending) {
    return (
      <div className={STATS}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[124px] rounded-2xl" />
        ))}
      </div>
    );
  }
  const rows = data ?? [];
  const sum = (of: (row: (typeof rows)[number]) => number) => rows.reduce((total, row) => total + of(row), 0);
  const given = rows.filter((row) => !row.selfAssigned);
  const people = new Set(given.map((row) => row.employeeId)).size;
  const answered = sum((row) => row.answered);
  // If they didn’t load, a dash: a 0 would be wrong.
  const show = (value: string) => (data ? value : "–");
  const under = (line: string) => (data ? line : "Didn’t load");
  return (
    <div className={STATS}>
      <StatTile
        icon={<UsersIcon />}
        label="Courses assigned"
        value={show(number(given.length))}
        footer={under(people ? `To ${peopleLabel(people)}` : "Nobody has one yet")}
      />
      <StatTile
        icon={<CheckCircleIcon />}
        label="Lessons completed"
        value={show(number(sum((row) => row.done)))}
        footer={under(`Of ${number(sum((row) => row.total))} in total`)}
      />
      <StatTile
        icon={<ClockIcon />}
        label="Overdue"
        value={show(number(rows.filter((row) => row.status === "late").length))}
        footer={under("Past their due date")}
      />
      <StatTile
        icon={<TargetIcon />}
        label="Right first time"
        value={answered ? `${Math.round((sum((row) => row.rightFirstTime) / answered) * 100)}%` : "–"}
        footer={under(answered ? `Of ${number(answered)} ${answered === 1 ? "answer" : "answers"}` : "No answers yet")}
      />
    </div>
  );
}
