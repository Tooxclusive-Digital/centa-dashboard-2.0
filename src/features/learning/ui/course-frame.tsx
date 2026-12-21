"use client";

import { SettingsIcon } from "@/shared/ui/icons";
import { TabbedPage } from "@/shared/ui/tabbed-page";

import { useCourse } from "../api";
import { courseHref, LEARN, peopleHref, rulesHref } from "../routes";
import { CourseSettingsButton } from "./course-settings-sheet";

/** A course for HR: Lessons, Company rules and People, as tabs, with its settings behind the cog. */
export function CourseFrame({ slug, children }: { slug: string; children: React.ReactNode }) {
  const { data: course } = useCourse(slug);
  return (
    <TabbedPage
      title={course?.title ?? "Course"}
      back={{ label: "Back to Learn", href: LEARN }}
      action={
        <CourseSettingsButton
          slug={slug}
          variant="ghost"
          size="icon"
          title="Settings"
          aria-label="Course settings"
          className="[&_svg]:size-5"
        >
          <SettingsIcon />
        </CourseSettingsButton>
      }
      tabsLabel="Course"
      tabs={[
        { key: "lessons", label: "Lessons", href: courseHref(slug) },
        { key: "rules", label: "Company rules", href: rulesHref(slug) },
        { key: "people", label: "People", href: peopleHref(slug) },
      ]}
    >
      {children}
    </TabbedPage>
  );
}
