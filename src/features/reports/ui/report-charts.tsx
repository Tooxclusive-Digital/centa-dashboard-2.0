"use client";

import { format, subMonths } from "date-fns";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatNairaCompact } from "@/features/home/dashboard/model/format";
import { ChartTooltipBox } from "@/shared/ui/dashboard-card";
import { formatCurrency } from "@/shared/utils/formatCurrency";

/** Fixed order, checked for colour-blind separation. Keys and gaps carry identity too. */
export const CATEGORY_COLORS = ["#00809A", "#F2546B", "#B8790A", "#5B4FB5"] as const;
export const SINGLE_COLOR = "#1C8792";
const AXIS_TEXT = "#6B7785";

/** The last `count` calendar months, oldest first. */
export function rollingMonths(count = 12) {
  return Array.from({ length: count }, (_, i) => {
    const date = subMonths(new Date(), count - 1 - i);
    return {
      key: format(date, "yyyy-MM"),
      label: format(date, "MMM"),
      title: format(date, "MMMM yyyy"),
    };
  });
}

export function ChartKey({ series }: { series: readonly { label: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-2">
      {series.map(({ label, color }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
          {label}
        </li>
      ))}
    </ul>
  );
}

type BarRow = { label: string; title: string };
type TooltipRow = { label: string; value: string };

export function ReportBarChart<T extends BarRow>({
  rows,
  series,
  stacked = false,
  height = 260,
  name,
  extraTooltipRows,
  formatValue = formatCurrency,
  formatTick = formatNairaCompact,
}: {
  rows: T[];
  series: readonly { key: keyof T & string; label: string; color: string }[];
  stacked?: boolean;
  height?: number;
  /** What the chart shows, read out by screen readers. */
  name: string;
  extraTooltipRows?: (row: T) => TooltipRow[];
  formatValue?: (value: number) => string;
  formatTick?: (value: number) => string;
}) {
  const summary = rows
    .map(
      (row) =>
        `${row.title}: ${series.map((s) => `${s.label} ${formatValue(Number(row[s.key]))}`).join(", ")}`,
    )
    .join("; ");

  return (
    <div role="img" aria-label={`${name}. ${summary}.`} style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          barCategoryGap={stacked ? "38%" : "24%"}
          barGap={2}
          margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
        >
          <CartesianGrid vertical={false} stroke="#EEF1F3" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tickMargin={8}
            interval={rows.length <= 12 ? 0 : "preserveStartEnd"}
            tick={{ fill: AXIS_TEXT, fontSize: 12 }}
            tickFormatter={(value: string) => (value.length > 14 ? `${value.slice(0, 13)}…` : value)}
          />
          <YAxis
            width={52}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            tick={{ fill: AXIS_TEXT, fontSize: 12 }}
            tickFormatter={formatTick}
          />
          <Tooltip
            cursor={{ fill: "#F3F5F7" }}
            content={({ active, payload }) => {
              const row = payload?.[0]?.payload as T | undefined;
              if (!active || !row) return null;
              return (
                <ChartTooltipBox
                  title={row.title}
                  rows={[
                    ...series.map((s) => ({
                      label: s.label,
                      value: formatValue(Number(row[s.key])),
                    })),
                    ...(extraTooltipRows?.(row) ?? []),
                  ]}
                />
              );
            }}
          />
          {series.map((s, index) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              stackId={stacked ? "total" : undefined}
              fill={s.color}
              stroke={stacked ? "#FFFFFF" : undefined}
              strokeWidth={stacked ? 2 : 0}
              radius={!stacked || index === series.length - 1 ? [4, 4, 0, 0] : 0}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Largest first. Suits long names, which a vertical axis can't fit. */
export function RankedBars({
  rows,
  formatValue = formatCurrency,
}: {
  rows: { label: string; value: number }[];
  formatValue?: (value: number) => string;
}) {
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const max = Math.max(...sorted.map((row) => row.value), 1);

  return (
    <ul className="flex flex-col gap-3.5">
      {sorted.map((row) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-ink-2">{row.label}</span>
            <span className="shrink-0 font-medium tabular-nums text-ink">{formatValue(row.value)}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#EDF0F2]">
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.max((row.value / max) * 100, 1)}%`, backgroundColor: SINGLE_COLOR }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
