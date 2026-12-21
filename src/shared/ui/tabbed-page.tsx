"use client";

import { createContext, useContext, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import BackButton from "./back-button";
import { PILL_ACTIVE, PILL_BASE, PILL_IDLE } from "./filter-pills";
import { focusRing } from "./focus-ring";

export type PageTab = { key: string; label: string; href: string };

/**
 * Inside a tabbed page, a page's own header drops its title and puts its
 * buttons at the end of the tab row (PageHeader).
 */
const InTabbedPage = createContext<{ actions: HTMLElement | null } | null>(null);

export function useInTabbedPage() {
  return useContext(InTabbedPage) !== null;
}

/** The end of the tab row, where the tab's own buttons and links go. */
export function useTabActions() {
  return useContext(InTabbedPage)?.actions ?? null;
}

/** The tab a path is on: the longest tab address it is, or is under. */
export function activeTab<T extends { href: string }>(tabs: readonly T[], pathname: string): T | null {
  return (
    tabs
      .filter((tab) => pathname === tab.href || pathname.startsWith(tab.href + "/"))
      .sort((a, b) => b.href.length - a.href.length)[0] ?? null
  );
}

/**
 * Tabs that are links, so the tab you're on is in the address: it can be
 * shared and survives a refresh. Drawn like every other switcher (FilterPills).
 */
export function LinkTabs({ tabs, label, className }: { tabs: readonly PageTab[]; label: string; className?: string }) {
  const pathname = usePathname() ?? "";
  const current = activeTab(tabs, pathname);
  return (
    <nav aria-label={label} className={className}>
      <ul className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {tabs.map((tab) => {
          const active = tab.key === current?.key;
          return (
            <li key={tab.key}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(PILL_BASE, "no-underline", active ? PILL_ACTIVE : PILL_IDLE, focusRing)}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * One page made of tabs: an optional breadcrumb, the title (with a badge
 * at the end of its row), the tabs with the tab's buttons at the end of their row, then
 * the tab's page. Each tab is an existing page: its own header drops its
 * title and hands its buttons to the tab row. Pages under a tab (an editor,
 * a form) open without this frame, as they did before.
 */
export function TabbedPage({
  title,
  badge,
  action,
  crumbs,
  back,
  tabs,
  tabsLabel,
  tabsBesideTitle = false,
  children,
}: {
  title: string;
  badge?: string;
  /** At the end of the title's row, whichever tab is open. */
  action?: React.ReactNode;
  crumbs?: { label: string; href?: string }[];
  /** The round back button over the title, for one record opened from a list. */
  back?: { label: string; href: string };
  tabs: readonly PageTab[];
  tabsLabel?: string;
  /** Puts the tabs at the end of the title's row, for a page with two or three short ones. */
  tabsBesideTitle?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const [actions, setActions] = useState<HTMLDivElement | null>(null);
  const frame = useMemo(() => ({ actions }), [actions]);
  if (!tabs.some((tab) => tab.href === pathname)) return <>{children}</>;

  return (
    <>
      <div
        className={cn("flex flex-col", tabsBesideTitle ? "gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6" : "gap-4")}
      >
        <div className="min-w-0">
          {back ? <BackButton href={back.href} label={back.label} className="mb-4" /> : null}
          {crumbs?.length ? (
            <nav aria-label="Breadcrumb" className="mb-1.5">
              <ol className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium text-ink-3">
                {crumbs.map((crumb, i) => (
                  <li key={crumb.label} className="flex items-center gap-1.5">
                    {i > 0 ? <span aria-hidden="true">/</span> : null}
                    {crumb.href ? (
                      <Link
                        href={crumb.href}
                        className={cn("rounded text-ink-2 no-underline transition-colors hover:text-ink", focusRing)}
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span aria-current="page">{crumb.label}</span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="min-w-0 flex-1 font-display text-[20px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[22px]">
              {title}
            </h1>
            {badge ? (
              <span className="inline-flex h-6 items-center rounded-full bg-fill px-2.5 text-[12px] font-semibold text-ink-2">
                {badge}
              </span>
            ) : null}
            {action}
          </div>
        </div>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <LinkTabs tabs={tabs} label={tabsLabel ?? title} className="min-w-0" />
          <div ref={setActions} className="flex flex-wrap items-center gap-2.5 empty:hidden md:ml-auto" />
        </div>
      </div>
      <InTabbedPage.Provider value={frame}>{children}</InTabbedPage.Provider>
    </>
  );
}
