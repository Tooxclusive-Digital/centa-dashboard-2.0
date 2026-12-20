"use client";

import { useMemo, useState } from "react";

import { type ShoutoutsReport, useReportData } from "@/features/reports/people/api";
import { downloadCsv } from "@/features/reports/people/csv";
import { count, dayLabel, percent } from "@/features/reports/people/format";
import {
  CsvMenu,
  monthRows,
  PAIR_GRID,
  PeopleList,
  PeopleReportSkeleton,
  RangePills,
  type RangeKey,
  rangeOf,
  Refreshing,
  ReportToolbar,
  SimpleTable,
  TILE_GRID,
} from "@/features/reports/people/ui";
import { RankedBars, ReportBarChart, SINGLE_COLOR } from "@/features/reports/ui/report-charts";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { HeartIcon, StarIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { StatTile } from "@/shared/ui/stat-tile";

export function ShoutoutsReportView() {
  const [range, setRange] = useState<RangeKey>("12m");
  const period = useMemo(() => rangeOf(range), [range]);
  const { data, isPending, isPlaceholderData, refetch } = useReportData<ShoutoutsReport>(
    "/api/feed/reports/shoutouts",
    period,
  );

  const topValue = data?.byValue.find((v) => v.id !== null);
  const suffix = data ? `${data.from}-to-${data.to}` : "";
  const personColumns = [
    { header: "Name", value: (r: ShoutoutsReport["topRecipients"][number]) => r.name },
    { header: "Department", value: (r: ShoutoutsReport["topRecipients"][number]) => r.department },
    { header: "Shoutouts", value: (r: ShoutoutsReport["topRecipients"][number]) => r.count },
  ];

  return (
    <>
      <PageHeader title="Shoutouts">
        <CsvMenu
          disabled={!data}
          files={[
            {
              label: "By team",
              download: () =>
                downloadCsv(`shoutouts-by-team-${suffix}.csv`, data?.byDepartment ?? [], [
                  { header: "Department", value: (r) => r.name },
                  { header: "People", value: (r) => r.people },
                  { header: "Given", value: (r) => r.given },
                  { header: "Received", value: (r) => r.received },
                ]),
            },
            {
              label: "By value",
              download: () =>
                downloadCsv(`shoutouts-by-value-${suffix}.csv`, data?.byValue ?? [], [
                  { header: "Value", value: (r) => r.name },
                  { header: "Shoutouts", value: (r) => r.count },
                ]),
            },
            {
              label: "Most thanked",
              download: () => downloadCsv(`most-thanked-${suffix}.csv`, data?.topRecipients ?? [], personColumns),
            },
            {
              label: "Most generous",
              download: () => downloadCsv(`most-generous-${suffix}.csv`, data?.topGivers ?? [], personColumns),
            },
          ]}
        />
      </PageHeader>

      <ReportToolbar>
        <RangePills value={range} onChange={setRange} />
      </ReportToolbar>

      {isPending ? (
        <PeopleReportSkeleton />
      ) : !data ? (
        <LoadError message="This report didn’t load." onRetry={() => refetch()} />
      ) : (
        <Refreshing busy={isPlaceholderData}>
          <div className={TILE_GRID}>
            <StatTile
              icon={<HeartIcon />}
              label="Shoutouts"
              value={count(data.total)}
              footer={`${dayLabel(data.from)} to ${dayLabel(data.to)}`}
            />
            <StatTile
              label="Gave one"
              value={percent(data.gaveShare)}
              footer={`Of today’s ${count(data.headcount)} people`}
            />
            <StatTile
              label="Received one"
              value={percent(data.receivedShare)}
              footer={`Of today’s ${count(data.headcount)} people`}
            />
            <StatTile
              icon={<StarIcon />}
              label="Top value"
              value={topValue?.name ?? "—"}
              footer={topValue ? `${count(topValue.count)} shoutouts` : "No values named yet"}
            />
          </div>

          {data.total === 0 ? (
            <DashboardCard title="No shoutouts yet">
              <EmptyNote>No one gave a shoutout in this period. People give them from the feed.</EmptyNote>
            </DashboardCard>
          ) : (
            <>
              <DashboardCard title="Shoutouts by month">
                <ReportBarChart
                  name="Shoutouts by month"
                  rows={monthRows(data.byMonth)}
                  series={[{ key: "count", label: "Shoutouts", color: SINGLE_COLOR }]}
                  formatValue={count}
                  formatTick={count}
                />
              </DashboardCard>

              <div className={PAIR_GRID}>
                <DashboardCard title="By value" description="The company value each shoutout named.">
                  <RankedBars
                    rows={data.byValue.map((v) => ({ label: v.name, value: v.count }))}
                    formatValue={count}
                  />
                </DashboardCard>
                <DashboardCard title="By team" description="Given by and given to people in each department.">
                  <SimpleTable
                    caption="Shoutouts by team"
                    rows={data.byDepartment}
                    rowKey={(r) => r.id ?? "none"}
                    columns={[
                      { header: "Department", cell: (r) => r.name },
                      { header: "People", cell: (r) => count(r.people), numeric: true },
                      { header: "Given", cell: (r) => count(r.given), numeric: true },
                      { header: "Received", cell: (r) => count(r.received), numeric: true },
                    ]}
                  />
                </DashboardCard>
              </div>

              <div className={PAIR_GRID}>
                <DashboardCard title="Most thanked">
                  <PeopleList people={data.topRecipients} unit="shoutout" />
                </DashboardCard>
                <DashboardCard title="Most generous">
                  <PeopleList people={data.topGivers} unit="shoutout" />
                </DashboardCard>
              </div>
            </>
          )}
        </Refreshing>
      )}
    </>
  );
}
