"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { reportAreaHref } from "@/features/reports/config/catalog";
import type { payrollOverview } from "@/types/analytics.type";

import { formatNairaCompact, longMonth, shortMonth } from "../model/format";
import {
  CardLink,
  ChartTooltipBox,
  DashboardCard,
  EmptyNote,
  Figure,
  Skeleton,
} from "@/shared/ui/dashboard-card";

// Single series: brand teal, latest month one step darker (emphasis, not identity).
const BAR = "#1C8792";
const BAR_LATEST = "#00626F";
const GRID = "#EEF1F3";
const AXIS_TEXT = "#6B7785";

type Row = { key: string; label: string; month: string; cost: number; deductions: number };

export function PayrollCostCard({
  summary,
  loading,
}: {
  summary?: payrollOverview[];
  loading: boolean;
}) {
  const rows: Row[] = (summary ?? [])
    .filter((e) => e.payrollMonth)
    .slice()
    .sort((a, b) => a.payrollMonth.localeCompare(b.payrollMonth))
    .slice(-6)
    .map((e) => ({
      key: e.payrollMonth,
      label: shortMonth(e.payrollMonth),
      month: longMonth(e.payrollMonth),
      cost: Number(e.totalPayrollCost) || 0,
      deductions: Number(e.totalDeductions) || 0,
    }));

  const latest = rows[rows.length - 1];
  const lastIndex = rows.length - 1;

  return (
    <DashboardCard
      title="Payroll cost"
      description="Total payroll cost, last 6 months"
      action={<CardLink href={reportAreaHref("payroll")}>Payroll reports</CardLink>}
      className="flex-[2_1_560px] max-sm:basis-full"
    >
      {loading ? (
        <>
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-[220px] w-full" />
        </>
      ) : !latest ? (
        <EmptyNote>
          No payroll runs yet. <CardLink href="/dashboard/payroll">Run your first payroll</CardLink>
        </EmptyNote>
      ) : (
        <>
          <div className="flex flex-wrap gap-8">
            <Figure value={formatNairaCompact(latest.cost)} label={latest.month} />
            <Figure
              value={formatNairaCompact(latest.deductions)}
              label="Deductions"
              muted
              divided
            />
          </div>

          <div
            role="img"
            aria-label={`Bar chart of monthly payroll cost: ${rows
              .map((r) => `${r.month} ${formatNairaCompact(r.cost)}`)
              .join(", ")}.`}
            className="relative min-h-[220px] w-full flex-1"
          >
            {/* Absolute so the chart gets a definite height whether the card
                is stretched (desktop row) or sized by content (phones). */}
            <div className="absolute inset-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 22, right: 4, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis
                  dataKey="label"
                  axisLine={{ stroke: "#D5DAE0" }}
                  tickLine={false}
                  tickMargin={8}
                  tick={{ fill: AXIS_TEXT, fontSize: 12 }}
                />
                <YAxis
                  width={52}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: AXIS_TEXT, fontSize: 12 }}
                  tickFormatter={(v: number) => formatNairaCompact(v)}
                />
                <Tooltip
                  cursor={{ fill: "rgba(0, 98, 111, 0.06)", radius: 6 }}
                  content={({ active, payload }) => {
                    const row = payload?.[0]?.payload as Row | undefined;
                    if (!active || !row) return null;
                    return (
                      <ChartTooltipBox
                        title={row.month}
                        rows={[
                          { label: "Payroll cost", value: formatNairaCompact(row.cost) },
                          { label: "Deductions", value: formatNairaCompact(row.deductions) },
                        ]}
                      />
                    );
                  }}
                />
                <Bar dataKey="cost" maxBarSize={40} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                  {rows.map((r, i) => (
                    <Cell key={r.key} fill={i === lastIndex ? BAR_LATEST : BAR} />
                  ))}
                  <LabelList
                    dataKey="cost"
                    content={(props) => {
                      const { index, x, y, width, value } = props as {
                        index?: number;
                        x?: number;
                        y?: number;
                        width?: number;
                        value?: number;
                      };
                      if (index !== lastIndex || x == null || y == null || width == null) return null;
                      return (
                        <text
                          x={x + width / 2}
                          y={y - 8}
                          textAnchor="middle"
                          fill="#14212B"
                          fontSize={12}
                          fontWeight={600}
                        >
                          {formatNairaCompact(Number(value) || 0)}
                        </text>
                      );
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </DashboardCard>
  );
}
