"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { FilterPills } from "@/shared/ui/filter-pills";
import { focusRing } from "@/shared/ui/focus-ring";
import { ChevronRightIcon, SearchIcon, StarIcon } from "@/shared/ui/icons";
import PageHeader from "@/shared/ui/page-header";

import { REPORT_AREAS, reportsFor, type ReportArea, type ReportEntry } from "../config/catalog";
import { useStarredReports } from "../model/use-starred-reports";

type AreaFilter = "all" | ReportArea;

const AREA_LABEL = Object.fromEntries(REPORT_AREAS.map((a) => [a.key, a.label])) as Record<ReportArea, string>;

/**
 * Every report someone can open, in one place: search them, narrow to an
 * area, and star the ones you come back to.
 */
export function ReportsHub() {
  const { data: session } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { starred, toggle } = useStarredReports();
  const [query, setQuery] = useState("");

  const visible = useMemo(
    () => reportsFor((session?.permissions ?? []) as string[]),
    [session?.permissions],
  );
  const areas = REPORT_AREAS.filter((area) => visible.some((report) => report.area === area.key));

  // The area lives in the address, so a module can link straight to its reports.
  const asked = searchParams.get("area");
  const area: AreaFilter = areas.some((a) => a.key === asked) ? (asked as ReportArea) : "all";
  const setArea = (next: AreaFilter) =>
    router.replace(next === "all" ? pathname : `${pathname}?area=${next}`, { scroll: false });

  const needle = query.trim().toLowerCase();
  const matches = visible.filter(
    (report) =>
      (area === "all" || report.area === area) &&
      (!needle ||
        `${report.title} ${report.description} ${report.keywords ?? ""} ${AREA_LABEL[report.area]}`
          .toLowerCase()
          .includes(needle)),
  );
  const pinned = visible.filter((report) => starred.includes(report.id));
  const showPinned = area === "all" && !needle && pinned.length > 0;

  if (!session) return <PageHeader title="Reports" />;

  if (visible.length === 0) {
    return (
      <>
        <PageHeader title="Reports" />
        <DashboardCard title="No reports for your role">
          <EmptyNote>Reports cover people, culture, payroll, attendance, leave and performance. Ask an admin if you need one.</EmptyNote>
        </DashboardCard>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Reports" />

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex h-10 w-full items-center gap-2 rounded-[10px] border-[1.5px] border-border bg-white px-3 text-ink-3 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/14 sm:w-72">
          <SearchIcon className="size-4" strokeWidth={2} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search reports"
            placeholder="Search reports"
            className="min-w-0 flex-1 border-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-4"
          />
        </label>
        {areas.length > 1 ? (
          <FilterPills
            label="Area"
            value={area}
            onChange={setArea}
            options={[
              { value: "all" as AreaFilter, label: "All" },
              ...areas.map((a) => ({ value: a.key as AreaFilter, label: a.label })),
            ]}
          />
        ) : null}
      </div>

      {showPinned ? (
        <DashboardCard title="Starred">
          <ReportList reports={pinned} starred={starred} onStar={toggle} showArea />
        </DashboardCard>
      ) : null}

      {matches.length === 0 ? (
        <DashboardCard title="No reports match">
          <EmptyNote>Try another word, or show all areas.</EmptyNote>
        </DashboardCard>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-2">
          {areas
            .filter((a) => matches.some((report) => report.area === a.key))
            .map((a) => (
              <DashboardCard key={a.key} title={a.label}>
                <ReportList
                  reports={matches.filter((report) => report.area === a.key)}
                  starred={starred}
                  onStar={toggle}
                />
              </DashboardCard>
            ))}
        </div>
      )}
    </>
  );
}

function ReportList({
  reports,
  starred,
  onStar,
  showArea = false,
}: {
  reports: ReportEntry[];
  starred: readonly string[];
  onStar: (id: string) => void;
  /** Starred reports come from every area, so say which. */
  showArea?: boolean;
}) {
  return (
    <ul className="flex flex-col">
      {reports.map((report) => {
        const isStarred = starred.includes(report.id);
        return (
          <li
            key={report.id}
            className="group relative flex items-center gap-3 border-t border-line-faint py-3.5 first:border-t-0 first:pt-0 last:pb-0"
          >
            <div className="min-w-0 flex-1">
              <Link
                href={report.href}
                className={cn(
                  "rounded-sm text-sm font-semibold text-ink no-underline after:absolute after:inset-0 group-hover:text-primary",
                  focusRing,
                )}
              >
                {report.title}
              </Link>
              <p className="mt-0.5 text-[13px] text-ink-3">
                {showArea ? <span className="font-medium text-ink-2">{AREA_LABEL[report.area]} · </span> : null}
                {report.description}
              </p>
            </div>
            <button
              type="button"
              aria-pressed={isStarred}
              aria-label={isStarred ? `Unstar ${report.title}` : `Star ${report.title}`}
              title={isStarred ? "Unstar" : "Star"}
              onClick={() => onStar(report.id)}
              className={cn(
                "relative z-10 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] transition-colors hover:bg-fill",
                isStarred ? "text-amber" : "text-ink-4 hover:text-ink-2",
                focusRing,
              )}
            >
              <StarIcon className={cn("size-[18px]", isStarred && "fill-amber")} />
            </button>
            <ChevronRightIcon
              className="size-4 shrink-0 text-ink-4 transition-transform group-hover:translate-x-0.5"
              strokeWidth={2}
            />
          </li>
        );
      })}
    </ul>
  );
}
