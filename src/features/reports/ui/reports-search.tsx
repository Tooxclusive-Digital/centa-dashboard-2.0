"use client";

import { useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

import { SearchIcon } from "@/shared/ui/icons";

import { REPORTS_HOME, reportAreaAt } from "../config/catalog";
import { setReportSearch, useReportSearch } from "../model/use-report-search";

/**
 * The search at the top of the Reports panel. It narrows the list on the
 * Reports page (all of them, or the area you're in); typed from a report,
 * it opens all of them to search.
 */
export function ReportsSearch({ onNavigate }: { onNavigate?: () => void }) {
  const query = useReportSearch();
  const pathname = usePathname() ?? "";
  const router = useRouter();
  // Once per page, so each letter typed while it opens doesn't open it again.
  const leftFrom = useRef<string | null>(null);
  const onList = pathname === REPORTS_HOME || Boolean(reportAreaAt(pathname));

  return (
    <form
      role="search"
      aria-label="Reports"
      onSubmit={(event) => {
        event.preventDefault();
        // In the mobile menu: close it, to show what was found.
        onNavigate?.();
      }}
    >
      <label className="flex h-9 w-full items-center gap-2 rounded-[10px] border-[1.5px] border-border bg-white px-2.5 text-ink-3 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/14">
        <SearchIcon className="size-4 shrink-0" strokeWidth={2} />
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setReportSearch(event.target.value);
            if (!onList && leftFrom.current !== pathname) {
              leftFrom.current = pathname;
              router.push(REPORTS_HOME);
            }
          }}
          aria-label="Search reports"
          placeholder="Search reports"
          className="min-w-0 flex-1 border-0 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-ink-4"
        />
      </label>
    </form>
  );
}
