"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { SummaryData } from "../model/types";
import { longMonth, shortMonth } from "../model/format";
import {
  CardLink,
  ChartTooltipBox,
  DashboardCard,
  EmptyNote,
  Figure,
  Skeleton,
} from "@/shared/ui/dashboard-card";

const LINE = "#00626F";
const AREA = "#1C8792";
const AXIS_TEXT = "#6B7785";

type Row = {
  key: string;
  label: string;
  month: string;
  present: number;
  late: number;
  absent: number;
};

const pct = (n: number) => `${n.toFixed(1)}%`;

/** Share of attendance records that were on time, late or absent, per month. */
export function AttendanceCard({
  summary,
  loading,
}: {
  summary?: SummaryData["attendanceSummary"];
  loading: boolean;
}) {
  const rows: Row[] = (summary ?? []).slice(-6).map((e, i) => {
    const total = e.present + e.absent + e.late || 1;
    return {
      key: `${e.month}-${i}`,
      label: shortMonth(e.month),
      month: longMonth(e.month),
      present: (e.present / total) * 100,
      late: (e.late / total) * 100,
      absent: (e.absent / total) * 100,
    };
  });

  const latest = rows[rows.length - 1];
  const lastIndex = rows.length - 1;
  const min = rows.length ? Math.min(...rows.map((r) => r.present)) : 0;
  // Zoom in on the band the line lives in, with ticks on round 5% steps
  // (a line chart doesn't need a zero baseline).
  const yMin = Math.max(0, Math.floor((min - 4) / 5) * 5);
  const span = 100 - yMin;
  const step = span <= 20 ? 5 : span <= 50 ? 10 : 25;
  const yTicks = Array.from(
    { length: Math.floor(span / step) + 1 },
    (_, i) => yMin + i * step,
  );

  return (
    <DashboardCard
      title="Attendance"
      description="Share of attendance records, last 6 months"
      action={
        <CardLink href="/dashboard/attendance/reports/attendance-summary">
          Attendance summary
        </CardLink>
      }
      className="flex-[2_1_560px] max-sm:basis-full"
    >
      {loading ? (
        <>
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-[180px] w-full" />
        </>
      ) : !latest ? (
        <EmptyNote>No attendance recorded yet.</EmptyNote>
      ) : (
        <>
          <div className="flex flex-wrap gap-x-8 gap-y-4">
            <Figure
              value={pct(latest.present)}
              label={`Present · ${latest.month}`}
              className="max-sm:w-full"
            />
            <Figure
              value={pct(latest.late)}
              label="Late"
              muted
              divided
              size="sm"
              className="max-sm:border-l-0 max-sm:pl-0"
            />
            <Figure value={pct(latest.absent)} label="Absent" muted divided size="sm" />
          </div>

          <div
            role="img"
            aria-label={`Line chart of the monthly present rate: ${rows
              .map((r) => `${r.month} ${pct(r.present)}`)
              .join(", ")}.`}
            className="relative min-h-[180px] w-full flex-1"
          >
            <div className="absolute inset-0">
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
                  domain={[yMin, 100]}
                  ticks={yTicks}
                  interval={0}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: AXIS_TEXT, fontSize: 12 }}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip
                  cursor={{ stroke: "#D5DAE0", strokeWidth: 1 }}
                  content={({ active, payload }) => {
                    const row = payload?.[0]?.payload as Row | undefined;
                    if (!active || !row) return null;
                    return (
                      <ChartTooltipBox
                        title={row.month}
                        rows={[
                          { label: "Present", value: pct(row.present) },
                          { label: "Late", value: pct(row.late) },
                          { label: "Absent", value: pct(row.absent) },
                        ]}
                      />
                    );
                  }}
                />
                <Area
                  type="linear"
                  dataKey="present"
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
          </div>
        </>
      )}
    </DashboardCard>
  );
}
