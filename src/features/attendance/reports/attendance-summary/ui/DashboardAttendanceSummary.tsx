"use client";

import { format, subDays } from "date-fns";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { HeroFigure } from "@/features/attendance/core/ui/day-hero";
import { RateBars } from "@/features/attendance/core/ui/rate-bars";
import { cn } from "@/lib/utils";
import { Avatars } from "@/shared/ui/avatars";
import { BrandRing } from "@/shared/ui/brand-ring";
import {
  ChartTooltipBox,
  DashboardCard,
  EmptyNote,
} from "@/shared/ui/dashboard-card";
import { PANEL_CLASS, PanelBar } from "@/shared/ui/panel-meter";

import type { AttendanceReportDashboard } from "../types/attendance-report.types";

const LINE = "#00626F";
const AREA = "#1C8792";
const AXIS_TEXT = "#6B7785";

const COLUMNS = "grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12";

/** "84.52%" → 84.5 */
const rateValue = (rate: string | undefined) =>
  Math.round((parseFloat(rate ?? "") || 0) * 10) / 10;

/** "Ada Obi (3)" → name and count. */
function parseLateArrival(entry: string) {
  const match = entry.match(/^(.*) \((\d+)\)$/);
  return match
    ? { name: match[1].trim(), count: Number(match[2]) }
    : { name: entry, count: 0 };
}

function SevenDayTrend({ trend }: { trend: number[] }) {
  const today = new Date();
  const rows = trend.map((percent, index) => {
    const day = subDays(today, trend.length - 1 - index);
    return {
      key: index,
      label: format(day, "EEE"),
      title: format(day, "EEE d MMM"),
      percent,
    };
  });
  const lastIndex = rows.length - 1;

  return (
    <DashboardCard
      title="Last 7 days"
      description="Share of staff who clocked in each day"
      className="xl:col-span-8"
    >
      {rows.length === 0 ? (
        <EmptyNote>No attendance recorded yet.</EmptyNote>
      ) : (
        <div
          role="img"
          aria-label={`Line chart of daily attendance: ${rows
            .map((r) => `${r.title} ${r.percent}%`)
            .join(", ")}.`}
          className="h-[220px] w-full"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows} margin={{ top: 12, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#EEF1F3" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tickMargin={8}
                tick={{ fill: AXIS_TEXT, fontSize: 12 }}
              />
              <YAxis
                width={44}
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: AXIS_TEXT, fontSize: 12 }}
                tickFormatter={(v: number) => `${v}%`}
              />
              <Tooltip
                cursor={{ stroke: "#D5DAE0", strokeWidth: 1 }}
                content={({ active, payload }) => {
                  const row = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                  if (!active || !row) return null;
                  return (
                    <ChartTooltipBox
                      title={row.title}
                      rows={[{ label: "Clocked in", value: `${row.percent}%` }]}
                    />
                  );
                }}
              />
              <Area
                type="linear"
                dataKey="percent"
                stroke={LINE}
                strokeWidth={2}
                fill={AREA}
                fillOpacity={0.08}
                isAnimationActive={false}
                activeDot={{ r: 5, fill: LINE, stroke: "#FFFFFF", strokeWidth: 2 }}
                dot={(props: { index?: number; cx?: number; cy?: number }) => {
                  const { index, cx, cy } = props;
                  if (index !== lastIndex || cx == null || cy == null) {
                    return <g key={`dot-${index}`} />;
                  }
                  return (
                    <circle
                      key={`dot-${index}`}
                      cx={cx}
                      cy={cy}
                      r={5}
                      fill={LINE}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  );
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </DashboardCard>
  );
}

export function DashboardAttendanceSummary({
  dashboard,
}: {
  dashboard?: AttendanceReportDashboard;
}) {
  const weekRate = rateValue(dashboard?.wtdAttendanceRate);
  const lateArrivals = (dashboard?.topLateArrivals ?? []).map(parseLateArrival);
  const departments = (dashboard?.departmentRates ?? [])
    .map((d) => ({ label: d.department, percent: Math.round(rateValue(d.rate)) }))
    .sort((a, b) => a.percent - b.percent);

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <div className={COLUMNS}>
        <section aria-label="Attendance this week" className={cn(PANEL_CLASS, "min-h-[260px] gap-7 xl:col-span-8")}>
          <BrandRing className="-bottom-[170px] -right-24 size-80 max-md:hidden" />

          <div className="relative flex flex-col gap-2">
            <span className="text-sm font-medium text-panel-ink">
              Attendance this week so far
            </span>
            <span className="font-display text-[44px] font-semibold leading-none tracking-[-0.03em] text-cream sm:text-[56px]">
              {weekRate}%
            </span>
          </div>

          <div className="relative flex max-w-[620px] flex-col gap-5">
            <PanelBar label="Attendance this week so far" percent={weekRate} />
            <div className="grid grid-cols-2 gap-x-6">
              <HeroFigure
                label="Absenteeism, last 30 days"
                value={`${rateValue(dashboard?.rolling30DayAbsenteeismRate)}%`}
              />
              <HeroFigure
                label="Overtime this month"
                value={dashboard?.overtimeThisMonth ?? "–"}
              />
            </div>
          </div>
        </section>

        <DashboardCard
          title="Most late arrivals"
          description="This month so far"
          className="xl:col-span-4"
        >
          {lateArrivals.length ? (
            <ul className="flex flex-col">
              {lateArrivals.map(({ name, count }) => (
                <li
                  key={name}
                  className="flex items-center gap-3 border-t border-line-faint py-2.5 first:border-t-0 first:pt-0 last:pb-0"
                >
                  <Avatars name={name} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold capitalize text-ink">
                    {name}
                  </span>
                  <span className="shrink-0 text-[13px] tabular-nums text-ink-3">
                    {count} {count === 1 ? "time" : "times"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyNote>No late arrivals this month.</EmptyNote>
          )}
        </DashboardCard>
      </div>

      <div className={COLUMNS}>
        <SevenDayTrend trend={dashboard?.sevenDayTrend ?? []} />
        <DashboardCard
          title="By department"
          description="Clocked in today, lowest first"
          className="xl:col-span-4"
        >
          {departments.length ? (
            <RateBars rows={departments} />
          ) : (
            <EmptyNote>No departments to show yet.</EmptyNote>
          )}
        </DashboardCard>
      </div>
    </div>
  );
}
