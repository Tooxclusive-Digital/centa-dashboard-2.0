"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { ChevronRightIcon, StarIcon } from "@/shared/ui/icons";
import PageHeader from "@/shared/ui/page-header";

import { REPORT_AREAS, reportsFor, type ReportArea, type ReportEntry } from "../config/catalog";
import { useReportSearch } from "../model/use-report-search";
import { useStarredReports } from "../model/use-starred-reports";

const AREA_LABEL = Object.fromEntries(REPORT_AREAS.map((a) => [a.key, a.label])) as Record<ReportArea, string>;

/**
 * The reports someone can open: all of them (your starred ones first), or
 * one area's. Which area is the address (the Reports panel links to each),
 * and the panel's search narrows the list.
 */
export function ReportsHub({ area }: { area?: ReportArea }) {
  const { data: session } = useSession();
  const { starred, toggle } = useStarredReports();
  const query = useReportSearch();
  const title = area ? AREA_LABEL[area] : "Reports";

  const visible = useMemo(
    () => reportsFor((session?.permissions ?? []) as string[]),
    [session?.permissions],
  );
  const inView = area ? visible.filter((report) => report.area === area) : visible;

  const needle = query.trim().toLowerCase();
  const matches = inView.filter(
    (report) =>
      !needle ||
      `${report.title} ${report.description} ${report.keywords ?? ""} ${AREA_LABEL[report.area]}`
        .toLowerCase()
        .includes(needle),
  );
  const pinned = visible.filter((report) => starred.includes(report.id));
  const showPinned = !area && !needle && pinned.length > 0;

  if (!session) return <PageHeader title={title} />;

  if (inView.length === 0) {
    return (
      <>
        <PageHeader title={title} />
        <DashboardCard title="No reports for your role">
          <EmptyNote>
            {area
              ? "Ask an admin if you need one of these."
              : "Reports cover people, culture, payroll, attendance, leave and performance. Ask an admin if you need one."}
          </EmptyNote>
        </DashboardCard>
      </>
    );
  }

  return (
    <>
      <PageHeader title={title} />

      {showPinned ? (
        <DashboardCard title="Starred">
          <ReportList reports={pinned} starred={starred} onStar={toggle} showArea />
        </DashboardCard>
      ) : null}

      {matches.length === 0 ? (
        <DashboardCard title="No reports match">
          <EmptyNote>{area ? "Try another word, or look in All." : "Try another word."}</EmptyNote>
        </DashboardCard>
      ) : area ? (
        <DashboardCard title={needle ? "Found" : "Reports"}>
          <ReportList reports={matches} starred={starred} onStar={toggle} />
        </DashboardCard>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-2">
          {REPORT_AREAS.filter((a) => matches.some((report) => report.area === a.key)).map((a) => (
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
