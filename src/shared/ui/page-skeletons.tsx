"use client";

import { Skeleton } from "./skeleton";

// ─── Shared primitives ───────────────────────────────────────────────────────

/** Mirrors <PageHeader> — title left, optional action slot right */
function PageHeaderSkeleton({ hasAction = true }: { hasAction?: boolean }) {
  return (
    <div className="md:flex justify-between items-center">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <Skeleton className="h-6 w-6 rounded" />
          <Skeleton className="h-7 w-48" />
        </div>
        <Skeleton className="h-4 w-72" />
      </div>
      {hasAction && <Skeleton className="h-9 w-32 mt-4 md:mt-0" />}
    </div>
  );
}

function TableRowsSkeleton({ rows = 7 }: { rows?: number }) {
  return (
    <div className="divide-y">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3">
          <Skeleton className="h-8 w-8 rounded-full shrink-0" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-24 hidden sm:block" />
          <div className="ml-auto flex items-center gap-3">
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── 1. Table / List pages ───────────────────────────────────────────────────
// Use for: Employees, Leave management, Candidates, Jobs, Offers, Interviews,
//          any page whose main content is a filterable data table.

export function TablePageSkeleton({ rows = 7 }: { rows?: number }) {
  return (
    <div className="px-5 py-4 space-y-6">
      <PageHeaderSkeleton />

      {/* Search + filter bar */}
      <div className="flex gap-2">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-9 w-36" />
      </div>

      {/* Table */}
      <div className="rounded-lg border overflow-hidden">
        {/* Column headers */}
        <div className="flex items-center gap-4 px-4 py-3 border-b bg-muted/40">
          {[20, 32, 24, 20, 16].map((w, i) => (
            <Skeleton key={i} className={`h-3 w-${w}`} />
          ))}
        </div>
        <TableRowsSkeleton rows={rows} />
      </div>
    </div>
  );
}

// ─── 2. Settings pages ───────────────────────────────────────────────────────
// Use for: Attendance settings, Organization, Permissions, Taxes, Audit logs,
//          any page built around a card with form field rows.

export function SettingsPageSkeleton({ fields = 5 }: { fields?: number }) {
  return (
    <div className="px-4 py-3 space-y-8">
      <PageHeaderSkeleton hasAction={false} />

      <div className="md:w-2/3 rounded-xl border p-6 space-y-6">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
        <div className="pt-2">
          <Skeleton className="h-9 w-24" />
        </div>
      </div>
    </div>
  );
}

// ─── 3. Toggle / Switch settings pages ──────────────────────────────────────
// Use for: pages where settings are label + switch rows (e.g. feature flags,
//          notification toggles, approval workflow toggles).

export function ToggleSettingsPageSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="px-4 py-3 space-y-8">
      <PageHeaderSkeleton hasAction={false} />

      <div className="md:w-2/3 rounded-xl border p-6 space-y-5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between">
            <div className="space-y-1">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-56" />
            </div>
            <Skeleton className="h-6 w-11 rounded-full shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 4. Employee / record detail pages ──────────────────────────────────────
// Use for: Employee detail, Candidate detail, Job detail — pages with a
//          profile header, tabs, and sectioned card content below.

export function DetailPageSkeleton() {
  return (
    <div className="px-4 py-4 space-y-6">
      {/* Back button */}
      <Skeleton className="h-8 w-20" />

      {/* Profile header card */}
      <div className="rounded-xl border p-5 flex items-center gap-5">
        <Skeleton className="h-16 w-16 rounded-full shrink-0" />
        <div className="space-y-2">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-4 w-28" />
          <div className="flex gap-2 mt-1">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b pb-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-24 rounded-md" />
        ))}
      </div>

      {/* Content cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="rounded-xl border p-5 space-y-4">
            <Skeleton className="h-5 w-32" />
            {Array.from({ length: 4 }).map((_, j) => (
              <div key={j} className="space-y-1">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-4 w-40" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 5. Overview / dashboard pages ──────────────────────────────────────────
// Use for: Payroll overview, Performance, Attendance reports — pages that lead
//          with stat cards then a chart and a table below.

export function OverviewPageSkeleton({
  cards = 4,
  hasChart = true,
}: {
  cards?: number;
  hasChart?: boolean;
}) {
  return (
    <div className="px-5 py-4 space-y-6">
      <div className="md:flex justify-between items-center">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        {/* Month / period selector */}
        <Skeleton className="h-9 w-36 mt-4 md:mt-0" />
      </div>

      {/* Stat cards */}
      <div className={`grid grid-cols-2 sm:grid-cols-${cards} gap-4`}>
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="rounded-xl border p-4 space-y-3">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>

      {/* Chart area */}
      {hasChart && <Skeleton className="h-52 w-full rounded-xl" />}

      {/* Table */}
      <div className="rounded-lg border overflow-hidden">
        <div className="flex items-center gap-4 px-4 py-3 border-b bg-muted/40">
          {[28, 20, 20, 16].map((w, i) => (
            <Skeleton key={i} className={`h-3 w-${w}`} />
          ))}
        </div>
        <TableRowsSkeleton rows={5} />
      </div>
    </div>
  );
}

// ─── 6. Form / create / edit pages ──────────────────────────────────────────
// Use for: Create job, Create offer, Edit employee, multi-section forms.

export function FormPageSkeleton({
  sections = 2,
  fieldsPerSection = 4,
}: {
  sections?: number;
  fieldsPerSection?: number;
}) {
  return (
    <div className="px-5 py-4 space-y-6">
      {/* Back + title */}
      <Skeleton className="h-8 w-20" />
      <div className="space-y-1">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>

      {/* Sections */}
      {Array.from({ length: sections }).map((_, s) => (
        <div key={s} className="rounded-xl border p-5 space-y-5">
          <Skeleton className="h-5 w-36" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Array.from({ length: fieldsPerSection }).map((_, f) => (
              <div key={f} className="space-y-1.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Submit row */}
      <div className="flex justify-end gap-3">
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-9 w-28" />
      </div>
    </div>
  );
}

// ─── 7. Home dashboard page ──────────────────────────────────────────────────
// Use for: /dashboard — mirrors the exact layout of DashboardPage:
//   greeting header | two-column (stat cards + payroll / leave card + quick actions)
//   | charts grid | employees table

export function DashboardHomeSkeleton() {
  return (
    <section className="px-4 space-y-6 py-4">
      {/* Greeting header */}
      <div className="space-y-1">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-36" />
      </div>

      {/* Two-column layout */}
      <div className="md:flex md:justify-between md:items-start gap-4">
        {/* Left — 70% */}
        <div className="space-y-4 md:w-[70%]">
          {/* DashboardBanner */}
          <Skeleton className="h-14 w-full rounded-xl" />

          {/* CompanySummary — 3 stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-md border p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-8 w-8 rounded-full" />
                </div>
                <Skeleton className="h-10 w-14" />
                <Skeleton className="h-3.5 w-20" />
              </div>
            ))}
          </div>

          {/* PayrollOverview */}
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>

        {/* Right — 35% */}
        <div className="md:w-[35%] space-y-4 mt-4 md:mt-0">
          {/* EmployeesOnLeaveCard */}
          <div className="rounded-lg border p-4 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-8 w-16 rounded-md" />
            </div>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-44" />
                </div>
              </div>
            ))}
          </div>

          {/* QuickActions — 2×2 info boxes */}
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl border p-3 space-y-1.5 shadow-sm">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 mt-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-md" />
            ))}
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-10">
        <Skeleton className="col-span-1 sm:col-span-2 h-52 rounded-xl" />
        <Skeleton className="h-52 rounded-xl" />
      </div>

      {/* Employees table */}
      <div className="rounded-lg border overflow-hidden mt-4">
        <div className="flex items-center gap-4 px-4 py-3 border-b bg-muted/40">
          {[32, 24, 20, 20, 16].map((w, i) => (
            <Skeleton key={i} className={`h-3 w-${w}`} />
          ))}
        </div>
        <TableRowsSkeleton rows={6} />
      </div>
    </section>
  );
}

// ─── 8. Tabs-only pages ──────────────────────────────────────────────────────
// Use for: Leave management, Performance reviews, any page whose top-level
//          chrome is a tab bar with a table under each tab.

export function TabsTablePageSkeleton({ tabs = 3, rows = 6 }: { tabs?: number; rows?: number }) {
  return (
    <div className="px-5 py-4 space-y-6">
      {/* Tab bar + action */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {Array.from({ length: tabs }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-24 rounded-md" />
          ))}
        </div>
        <Skeleton className="h-9 w-32" />
      </div>

      {/* Table */}
      <div className="rounded-lg border overflow-hidden">
        <div className="flex items-center gap-4 px-4 py-3 border-b bg-muted/40">
          {[28, 24, 20, 20, 16].map((w, i) => (
            <Skeleton key={i} className={`h-3 w-${w}`} />
          ))}
        </div>
        <TableRowsSkeleton rows={rows} />
      </div>
    </div>
  );
}
