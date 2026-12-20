"use client";

import { useState } from "react";

import { CATEGORY_COLORS, ChartKey, RankedBars, ReportBarChart, SINGLE_COLOR } from "@/features/reports/ui/report-charts";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { UserMinusIcon, UserPlusIcon, UsersIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { StatTile } from "@/shared/ui/stat-tile";

import { type HeadcountReport, useReportData } from "./api";
import { downloadCsv } from "./csv";
import { count, dayLabel, monthTitle, STATUS_LABEL } from "./format";
import {
  CsvMenu,
  monthRows,
  MonthsPills,
  type MonthsWindow,
  NO_ORG_FILTER,
  OrgFilters,
  PAIR_GRID,
  PeopleReportSkeleton,
  Refreshing,
  ReportToolbar,
  TILE_GRID,
} from "./ui";

const MOVES = [
  { key: "joiners", label: "Joiners", color: CATEGORY_COLORS[0] },
  { key: "leavers", label: "Leavers", color: CATEGORY_COLORS[1] },
] as const;

const signed = (n: number) => (n > 0 ? `+${count(n)}` : n < 0 ? `−${count(-n)}` : "0");

export function HeadcountReportView() {
  const [months, setMonths] = useState<MonthsWindow>("12");
  const [org, setOrg] = useState(NO_ORG_FILTER);
  const { data, isPending, isPlaceholderData, refetch } = useReportData<HeadcountReport>(
    "/api/people-report/headcount",
    { months, ...org },
  );

  const trend = monthRows(data?.trend ?? []);
  const joiners = trend.reduce((sum, m) => sum + m.joiners, 0);
  const leavers = trend.reduce((sum, m) => sum + m.leavers, 0);
  const change = data ? data.total - data.startOfPeriod : 0;
  const since = trend[0] ? monthTitle(trend[0].month) : "";
  const stamp = data?.asOf ?? "";

  const breakdown = (rows: HeadcountReport["byDepartment"], label = (n: string) => n) =>
    rows.map((row) => ({ label: label(row.name), value: row.count }));

  return (
    <>
      <PageHeader title="Headcount">
        <CsvMenu
          disabled={!data}
          files={[
            {
              label: "Month by month",
              download: () =>
                downloadCsv(`headcount-by-month-${stamp}.csv`, data?.trend ?? [], [
                  { header: "Month", value: (r) => r.month },
                  { header: "Headcount at month end", value: (r) => r.headcount },
                  { header: "Joiners", value: (r) => r.joiners },
                  { header: "Leavers", value: (r) => r.leavers },
                ]),
            },
            {
              label: "By department",
              download: () =>
                downloadCsv(`headcount-by-department-${stamp}.csv`, data?.byDepartment ?? [], [
                  { header: "Department", value: (r) => r.name },
                  { header: "Headcount", value: (r) => r.count },
                ]),
            },
            {
              label: "By office",
              download: () =>
                downloadCsv(`headcount-by-office-${stamp}.csv`, data?.byLocation ?? [], [
                  { header: "Office", value: (r) => r.name },
                  { header: "Headcount", value: (r) => r.count },
                ]),
            },
          ]}
        />
      </PageHeader>

      <ReportToolbar>
        <MonthsPills value={months} onChange={setMonths} />
        <OrgFilters value={org} onChange={setOrg} />
      </ReportToolbar>

      {isPending ? (
        <PeopleReportSkeleton />
      ) : !data ? (
        <LoadError message="This report didn’t load." onRetry={() => refetch()} />
      ) : (
        <Refreshing busy={isPlaceholderData}>
          <div className={TILE_GRID}>
            <StatTile
              icon={<UsersIcon />}
              label="Headcount"
              value={count(data.total)}
              footer={`As of ${dayLabel(data.asOf)}`}
            />
            <StatTile
              label="Change"
              value={signed(change)}
              footer={
                data.startOfPeriod
                  ? `From ${count(data.startOfPeriod)} before ${since}`
                  : `Since ${since}`
              }
            />
            <StatTile icon={<UserPlusIcon />} label="Joiners" value={count(joiners)} footer={`Since ${since}`} />
            <StatTile icon={<UserMinusIcon />} label="Leavers" value={count(leavers)} footer={`Since ${since}`} />
          </div>

          <DashboardCard title="Headcount by month" description="People employed on the last day of each month.">
            <ReportBarChart
              name="Headcount by month"
              rows={trend}
              series={[{ key: "headcount", label: "Headcount", color: SINGLE_COLOR }]}
              formatValue={count}
              formatTick={count}
            />
          </DashboardCard>

          <DashboardCard title="Joiners and leavers" action={<ChartKey series={MOVES} />}>
            <ReportBarChart
              name="Joiners and leavers by month"
              rows={trend}
              series={MOVES}
              formatValue={count}
              formatTick={count}
              height={220}
            />
          </DashboardCard>

          {data.total === 0 ? (
            <DashboardCard title="Who works here">
              <EmptyNote>No one matches these filters today.</EmptyNote>
            </DashboardCard>
          ) : (
            <>
              <div className={PAIR_GRID}>
                <DashboardCard title="By department">
                  <RankedBars rows={breakdown(data.byDepartment)} formatValue={count} />
                </DashboardCard>
                <DashboardCard title="By office">
                  <RankedBars rows={breakdown(data.byLocation)} formatValue={count} />
                </DashboardCard>
              </div>
              <DashboardCard title="By status" description="Today’s employees, including those on leave or probation.">
                <RankedBars
                  rows={breakdown(data.byStatus, (s) => STATUS_LABEL[s] ?? s)}
                  formatValue={count}
                />
              </DashboardCard>
            </>
          )}
        </Refreshing>
      )}
    </>
  );
}
