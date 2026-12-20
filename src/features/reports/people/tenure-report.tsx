"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { RankedBars, ReportBarChart, SINGLE_COLOR } from "@/features/reports/ui/report-charts";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { ClockIcon, UsersIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatTile } from "@/shared/ui/stat-tile";

import { type TenureReport, useReportData } from "./api";
import { downloadCsv } from "./csv";
import { count, dayLabel, duration, percent } from "./format";
import {
  CsvMenu,
  NO_ORG_FILTER,
  OrgFilters,
  PAIR_GRID,
  PeopleReportSkeleton,
  Refreshing,
  ReportToolbar,
  TILE_GRID,
} from "./ui";

type Row = TenureReport["people"][number];

/** Axis labels short enough to fit under a bar; the tooltip has the full band. */
const SHORT_BAND: Record<string, string> = {
  "under-6m": "Under 6 mos",
  "6-12m": "6–12 mos",
  "1-2y": "1–2 yrs",
  "2-5y": "2–5 yrs",
  "5-10y": "5–10 yrs",
  "10y": "10+ yrs",
};

const columns: ColumnDef<Row>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Name" />,
    cell: ({ row }) => (
      <div className="min-w-0">
        <div className="truncate font-medium text-ink">{row.original.name}</div>
        {row.original.jobRole ? (
          <div className="truncate text-[13px] text-ink-3">{row.original.jobRole}</div>
        ) : null}
      </div>
    ),
  },
  {
    accessorKey: "department",
    header: ({ column }) => <SortHeader column={column} label="Department" />,
    cell: ({ row }) => row.original.department ?? "—",
  },
  {
    accessorKey: "location",
    header: "Office",
    cell: ({ row }) => row.original.location ?? "—",
  },
  {
    accessorKey: "startDate",
    header: "Started",
    cell: ({ row }) => <span className="tabular-nums">{dayLabel(row.original.startDate)}</span>,
  },
  {
    accessorKey: "months",
    header: ({ column }) => <SortHeader column={column} label="Service" />,
    cell: ({ row }) => duration(row.original.months),
  },
];

export function TenureReportView() {
  const router = useRouter();
  const [org, setOrg] = useState(NO_ORG_FILTER);
  const { data, isPending, isPlaceholderData, refetch } = useReportData<TenureReport>(
    "/api/people-report/tenure",
    org,
  );

  const underAYear = data?.buckets.filter((b) => b.key === "under-6m" || b.key === "6-12m").reduce((sum, b) => sum + b.count, 0) ?? 0;
  const bands = (data?.buckets ?? []).map((b) => ({ ...b, label: SHORT_BAND[b.key] ?? b.label, title: b.label }));

  return (
    <>
      <PageHeader title="Length of service">
        <CsvMenu
          disabled={!data}
          files={[
            {
              label: "Everyone",
              download: () =>
                downloadCsv(`length-of-service-${data?.asOf ?? ""}.csv`, data?.people ?? [], [
                  { header: "Name", value: (r) => r.name },
                  { header: "Job role", value: (r) => r.jobRole },
                  { header: "Department", value: (r) => r.department },
                  { header: "Office", value: (r) => r.location },
                  { header: "Start date", value: (r) => r.startDate },
                  { header: "Months of service", value: (r) => r.months },
                ]),
            },
            {
              label: "By department",
              download: () =>
                downloadCsv(`length-of-service-by-department-${data?.asOf ?? ""}.csv`, data?.byDepartment ?? [], [
                  { header: "Department", value: (r) => r.name },
                  { header: "People", value: (r) => r.people },
                  { header: "Average months of service", value: (r) => r.averageMonths },
                ]),
            },
          ]}
        />
      </PageHeader>

      <ReportToolbar>
        <OrgFilters value={org} onChange={setOrg} />
      </ReportToolbar>

      {isPending ? (
        <PeopleReportSkeleton />
      ) : !data ? (
        <LoadError message="This report didn’t load." onRetry={() => refetch()} />
      ) : data.total === 0 ? (
        <DashboardCard title="Length of service">
          <EmptyNote>No one matches these filters today.</EmptyNote>
        </DashboardCard>
      ) : (
        <Refreshing busy={isPlaceholderData}>
          <div className={TILE_GRID}>
            <StatTile icon={<UsersIcon />} label="People" value={count(data.total)} footer={`As of ${dayLabel(data.asOf)}`} />
            <StatTile icon={<ClockIcon />} label="Average" value={duration(data.averageMonths)} />
            <StatTile label="Median" value={duration(data.medianMonths)} footer="Half have served longer" />
            <StatTile
              label="Under a year"
              value={count(underAYear)}
              footer={`${percent(Math.round((underAYear / data.total) * 1000) / 10)} of people`}
            />
          </div>

          <div className={PAIR_GRID}>
            <DashboardCard title="By length of service">
              <ReportBarChart
                name="People by length of service"
                rows={bands}
                series={[{ key: "count", label: "People", color: SINGLE_COLOR }]}
                formatValue={count}
                formatTick={count}
              />
            </DashboardCard>
            <DashboardCard title="Average by department">
              <RankedBars
                rows={data.byDepartment.map((d) => ({ label: d.name, value: d.averageMonths }))}
                formatValue={duration}
              />
            </DashboardCard>
          </div>

          <section aria-labelledby="everyone-title" className="flex flex-col gap-3">
            <h2 id="everyone-title" className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
              Everyone, longest serving first
            </h2>
            <DataTable
              columns={columns}
              data={data.people}
              filterPlaceholder="Search people"
              onRowClick={(row) => router.push(`/dashboard/employees/${row.employeeId}`)}
              disableRowSelection
              preserveOrder
            />
          </section>
        </Refreshing>
      )}
    </>
  );
}
