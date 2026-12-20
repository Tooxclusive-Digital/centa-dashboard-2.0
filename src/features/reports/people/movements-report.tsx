"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { CATEGORY_COLORS, ChartKey, ReportBarChart } from "@/features/reports/ui/report-charts";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { UserMinusIcon, UserPlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatTile } from "@/shared/ui/stat-tile";

import { type Joiner, type Leaver, type MovementsReport, useReportData } from "./api";
import { downloadCsv } from "./csv";
import { count, dayLabel, duration, LEAVE_KIND_LABEL } from "./format";
import {
  CsvMenu,
  EmptyBox,
  monthRows,
  NO_ORG_FILTER,
  OrgFilters,
  PeopleReportSkeleton,
  RangePills,
  type RangeKey,
  rangeOf,
  Refreshing,
  ReportToolbar,
  TILE_GRID,
} from "./ui";

const MOVES = [
  { key: "joiners", label: "Joiners", color: CATEGORY_COLORS[0] },
  { key: "leavers", label: "Leavers", color: CATEGORY_COLORS[1] },
] as const;

function NameCell({ name, jobRole }: { name: string; jobRole: string | null }) {
  return (
    <div className="min-w-0">
      <div className="truncate font-medium text-ink">{name}</div>
      {jobRole ? <div className="truncate text-[13px] text-ink-3">{jobRole}</div> : null}
    </div>
  );
}

const personColumns = <T extends Joiner>(dateLabel: string): ColumnDef<T>[] => [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Name" />,
    cell: ({ row }) => <NameCell name={row.original.name} jobRole={row.original.jobRole} />,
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
    accessorKey: "date",
    header: ({ column }) => <SortHeader column={column} label={dateLabel} />,
    cell: ({ row }) => <span className="tabular-nums">{dayLabel(row.original.date)}</span>,
  },
];

const joinerColumns = personColumns<Joiner>("Started");

const leaverColumns: ColumnDef<Leaver>[] = [
  ...personColumns<Leaver>("Left"),
  {
    accessorKey: "kind",
    header: "How",
    cell: ({ row }) => LEAVE_KIND_LABEL[row.original.kind],
  },
  {
    accessorKey: "reason",
    header: "Reason",
    cell: ({ row }) => row.original.reason ?? "—",
  },
  {
    accessorKey: "monthsOfService",
    header: ({ column }) => <SortHeader column={column} label="Service" />,
    cell: ({ row }) => duration(row.original.monthsOfService),
  },
];

const signed = (n: number) => (n > 0 ? `+${count(n)}` : n < 0 ? `−${count(-n)}` : "0");

export function MovementsReportView() {
  const router = useRouter();
  const [range, setRange] = useState<RangeKey>("12m");
  const [org, setOrg] = useState(NO_ORG_FILTER);
  const period = useMemo(() => rangeOf(range), [range]);
  const { data, isPending, isPlaceholderData, refetch } = useReportData<MovementsReport>(
    "/api/people-report/movements",
    { ...period, ...org },
  );

  const open = (row: Joiner) => router.push(`/dashboard/employees/${row.employeeId}`);
  const firstYear = data?.leavers.filter((l) => l.monthsOfService < 12).length ?? 0;
  const suffix = data ? `${data.from}-to-${data.to}` : "";

  return (
    <>
      <PageHeader title="Joiners and leavers">
        <CsvMenu
          disabled={!data}
          files={[
            {
              label: "Joiners",
              download: () =>
                downloadCsv(`joiners-${suffix}.csv`, data?.joiners ?? [], [
                  { header: "Name", value: (r) => r.name },
                  { header: "Job role", value: (r) => r.jobRole },
                  { header: "Department", value: (r) => r.department },
                  { header: "Office", value: (r) => r.location },
                  { header: "Start date", value: (r) => r.date },
                ]),
            },
            {
              label: "Leavers",
              download: () =>
                downloadCsv(`leavers-${suffix}.csv`, data?.leavers ?? [], [
                  { header: "Name", value: (r) => r.name },
                  { header: "Job role", value: (r) => r.jobRole },
                  { header: "Department", value: (r) => r.department },
                  { header: "Office", value: (r) => r.location },
                  { header: "Leaving date", value: (r) => r.date },
                  { header: "How they left", value: (r) => LEAVE_KIND_LABEL[r.kind] },
                  { header: "Reason", value: (r) => r.reason },
                  { header: "Months of service", value: (r) => r.monthsOfService },
                ]),
            },
          ]}
        />
      </PageHeader>

      <ReportToolbar>
        <RangePills value={range} onChange={setRange} />
        <OrgFilters value={org} onChange={setOrg} />
      </ReportToolbar>

      {isPending ? (
        <PeopleReportSkeleton />
      ) : !data ? (
        <LoadError message="This report didn’t load." onRetry={() => refetch()} />
      ) : (
        <Refreshing busy={isPlaceholderData}>
          <div className={TILE_GRID}>
            <StatTile icon={<UserPlusIcon />} label="Joiners" value={count(data.joinersCount)} />
            <StatTile icon={<UserMinusIcon />} label="Leavers" value={count(data.leaversCount)} />
            <StatTile label="Net change" value={signed(data.net)} footer="Joiners minus leavers" />
            <StatTile
              label="Left in their first year"
              value={count(firstYear)}
              footer={data.leaversCount ? `Of ${count(data.leaversCount)} leavers` : undefined}
            />
          </div>

          <DashboardCard
            title="By month"
            description={`${dayLabel(data.from)} to ${dayLabel(data.to)}`}
            action={<ChartKey series={MOVES} />}
          >
            <ReportBarChart
              name="Joiners and leavers by month"
              rows={monthRows(data.byMonth)}
              series={MOVES}
              formatValue={count}
              formatTick={count}
            />
          </DashboardCard>

          <section aria-labelledby="joiners-title" className="flex flex-col gap-3">
            <h2 id="joiners-title" className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
              Joiners
            </h2>
            {data.joiners.length ? (
              <DataTable
                columns={joinerColumns}
                data={data.joiners}
                filterPlaceholder="Search joiners"
                onRowClick={open}
                disableRowSelection
              />
            ) : (
              <EmptyBox>No one started in this period.</EmptyBox>
            )}
          </section>

          <section aria-labelledby="leavers-title" className="flex flex-col gap-3">
            <h2 id="leavers-title" className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
              Leavers
            </h2>
            {data.leavers.length ? (
              <DataTable
                columns={leaverColumns}
                data={data.leavers}
                filterPlaceholder="Search leavers"
                onRowClick={open}
                disableRowSelection
              />
            ) : (
              <EmptyBox>No one left in this period.</EmptyBox>
            )}
          </section>
        </Refreshing>
      )}
    </>
  );
}
