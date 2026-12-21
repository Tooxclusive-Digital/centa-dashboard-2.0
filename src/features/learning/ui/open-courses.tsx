"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/shared/ui/button";
import { EmptyNote } from "@/shared/ui/dashboard-card";
import { FilterSelect } from "@/shared/ui/filter-select";
import { SearchIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";
import { SectionCard } from "@/shared/ui/page-container";

import { type OpenCourse, useStartCourse } from "../api";
import { categoriesOf, lessonsLabel } from "../format";
import { myCourseHref } from "../routes";
import { Cover } from "./slides/slide";

/** Small cards, four in a row. */
export const COURSE_GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

/** Up to this many, they're all in view, so there's nothing to search for. */
const TWO_ROWS = 8;

/** Courses HR has opened to staff. Starting one puts it with your own. */
export function OpenCourses({ courses }: { courses: OpenCourse[] }) {
  const router = useRouter();
  const start = useStartCourse((slug) => router.push(myCourseHref(slug)));
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const categories = categoriesOf(courses);
  // The last course in a category can be started, which takes the category away.
  const chosen = categories.includes(category) ? category : "all";
  const words = search.trim().toLowerCase();
  const shown = courses.filter(
    (course) =>
      (chosen === "all" || course.category === chosen) &&
      `${course.title} ${course.summary} ${course.category}`.toLowerCase().includes(words),
  );

  return (
    <section aria-labelledby="open-courses" className="flex flex-col gap-4">
      {/* The fields leave room for a label above them. These have none, so they move up level with the title. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h2 id="open-courses" className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
          Courses you can take
        </h2>
        {categories.length > 1 ? (
          <div className="-mt-2">
            <FilterSelect
              label="Category"
              allLabel="All categories"
              value={chosen}
              onChange={setCategory}
              options={categories}
            />
          </div>
        ) : null}
        {courses.length > TWO_ROWS ? (
          <div className="-mt-2 w-full sm:ml-auto sm:w-72">
            <Input
              type="search"
              aria-label="Search courses you can take"
              placeholder="Search courses"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              leftIcon={<SearchIcon className="size-4 text-ink-3" />}
            />
          </div>
        ) : null}
      </div>
      {shown.length ? null : <EmptyNote>No courses match.</EmptyNote>}
      <ul className={COURSE_GRID}>
        {shown.map((course) => (
          <li key={course.slug} className="flex">
            <SectionCard as="div" className="flex w-full flex-col overflow-hidden p-0 sm:p-0">
              <Cover
                colour={course.colour}
                label={course.first.code}
                title={course.first.title}
                picture={course.picture}
              />
              <div className="flex flex-1 flex-col gap-1.5 p-4">
                <p className="text-[13px] text-ink-3">
                  {course.category} · {lessonsLabel(course.lessons)}
                </p>
                <h3 className="text-base font-semibold leading-snug text-ink">{course.title}</h3>
                <p className="line-clamp-3 text-[13px] leading-relaxed text-ink-2">{course.summary}</p>
                <div className="mt-auto pt-2.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    aria-label={`Start ${course.title}`}
                    isLoading={start.isPending && start.variables === course.slug}
                    disabled={start.isPending}
                    onClick={() => start.mutate(course.slug)}
                  >
                    Start
                  </Button>
                </div>
              </div>
            </SectionCard>
          </li>
        ))}
      </ul>
    </section>
  );
}
