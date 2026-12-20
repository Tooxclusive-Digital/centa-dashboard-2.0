"use client";

import { useState } from "react";

import { RankedBars, ReportBarChart, SINGLE_COLOR } from "@/features/reports/ui/report-charts";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { StatTile } from "@/shared/ui/stat-tile";

import { type TurnoverReport, useReportData } from "./api";
import { downloadCsv } from "./csv";
import { count, dayLabel, percent } from "./format";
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
  SimpleTable,
  TILE_GRID,
} from "./ui";

const people = (n: number) => `${count(n)} ${n === 1 ? "person" : "people"}`;

export function TurnoverReportView() {
  const [months, setMonths] = useState<MonthsWindow>("12");
  const [org, setOrg] = useState(NO_ORG_FILTER);
  const { data, isPending, isPlaceholderData, refetch } = useReportData<TurnoverReport>(
    "/api/people-report/turnover",
    { months, ...org },
  );
  const suffix = data ? `${data.from}-to-${data.to}` : "";

  return (
    <>
      <PageHeader title="Turnover">
        <CsvMenu
          disabled={!data}
          files={[
            {
              label: "By month",
              download: () =>
                downloadCsv(`turnover-by-month-${suffix}.csv`, data?.byMonth ?? [], [
                  { header: "Month", value: (r) => r.month },
                  { header: "Leavers", value: (r) => r.leavers },
                  { header: "Turnover %", value: (r) => r.rate },
                ]),
            },
            {
              label: "By department",
              download: () =>
                downloadCsv(`turnover-by-department-${suffix}.csv`, data?.byDepartment ?? [], [
                  { header: "Department", value: (r) => r.name },
                  { header: "Average headcount", value: (r) => r.averageHeadcount },
                  { header: "Leavers", value: (r) => r.leavers },
                  { header: "Turnover %", value: (r) => r.rate },
                ]),
            },
            {
              label: "By reason",
              download: () =>
                downloadCsv(`leaving-reasons-${suffix}.csv`, data?.byReason ?? [], [
                  { header: "Reason", value: (r) => r.name },
                  { header: "Leavers", value: (r) => r.count },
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
              label="Turnover"
              value={percent(data.rate)}
              footer={`${people(data.leavers)} left, from ${count(data.averageHeadcount)} on average`}
            />
            <StatTile label="Voluntary" value={percent(data.voluntaryRate)} footer={`${people(data.voluntary)} resigned or retired`} />
            <StatTile label="Involuntary" value={percent(data.involuntaryRate)} footer={`${people(data.involuntary)} let go`} />
            <StatTile
              label="Left in their first year"
              value={count(data.earlyLeavers)}
              footer={data.leavers ? `Of ${count(data.leavers)} leavers` : undefined}
            />
          </div>

          <DashboardCard
            title="Turnover by month"
            description={`Leavers as a share of average headcount, ${dayLabel(data.from)} to ${dayLabel(data.to)}.`}
          >
            <ReportBarChart
              name="Turnover by month"
              rows={monthRows(data.byMonth)}
              series={[{ key: "rate", label: "Turnover", color: SINGLE_COLOR }]}
              formatValue={percent}
              formatTick={(n) => `${n}%`}
              extraTooltipRows={(row) => [{ label: "Leavers", value: count(row.leavers) }]}
            />
          </DashboardCard>

          <div className={PAIR_GRID}>
            <DashboardCard title="By department">
              {data.byDepartment.length ? (
                <SimpleTable
                  caption="Turnover by department"
                  rows={data.byDepartment}
                  rowKey={(r) => r.id ?? "none"}
                  columns={[
                    { header: "Department", cell: (r) => r.name },
                    { header: "Avg. headcount", cell: (r) => count(r.averageHeadcount), numeric: true },
                    { header: "Leavers", cell: (r) => count(r.leavers), numeric: true },
                    { header: "Turnover", cell: (r) => percent(r.rate), numeric: true },
                  ]}
                />
              ) : (
                <EmptyNote>No one worked here in this period.</EmptyNote>
              )}
            </DashboardCard>
            <DashboardCard title="Why people left" description="The reason recorded when they were offboarded.">
              {data.byReason.length ? (
                <RankedBars
                  rows={data.byReason.map((r) => ({ label: r.name, value: r.count }))}
                  formatValue={count}
                />
              ) : (
                <EmptyNote>No one left in this period.</EmptyNote>
              )}
            </DashboardCard>
          </div>

          {data.other ? (
            <p className="text-[13px] text-ink-3">
              {people(data.other)} left without being offboarded, so how they left isn’t known.
            </p>
          ) : null}
        </Refreshing>
      )}
    </>
  );
}
