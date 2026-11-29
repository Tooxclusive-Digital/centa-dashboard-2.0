/**
 * A measured task (a KPI): a unit, where it started, the target, and
 * whether higher or lower is better. The API adds the latest figure, how far
 * to target it is, and whether it's keeping up with the time gone.
 */
export type KpiUnit = "currency" | "percent" | "number";
export type KpiDirection = "increase" | "decrease";
export type KpiStatus = "achieved" | "on_track" | "at_risk" | "off_track";

export type Kpi = {
  unit: KpiUnit;
  start: number;
  target: number;
  direction: KpiDirection;
  /** The latest figure logged; null before the first check-in. */
  actual: number | null;
  /** Percent of the way from start to target; can pass 100. */
  achievement: number;
  status: KpiStatus;
};

export const KPI_UNIT_LABELS: Record<KpiUnit, string> = {
  currency: "Amount (₦)",
  percent: "Percentage",
  number: "Number",
};

export const KPI_STATUS_LABELS: Record<KpiStatus, string> = {
  achieved: "Achieved",
  on_track: "On track",
  at_risk: "At risk",
  off_track: "Off track",
};

const compact = new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 });
const full = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 2 });

/** A figure in its unit: ₦8,000,000, 72%, 140. `short` gives ₦8M. */
export function formatKpiValue(unit: KpiUnit, value: number | null | undefined, short = false) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "–";
  const number = short && Math.abs(value) >= 10_000 ? compact.format(value) : full.format(value);
  if (unit === "currency") return `₦${number}`;
  if (unit === "percent") return `${number}%`;
  return number;
}

/** "₦8,000,000 of ₦10,000,000", or "No figure yet of ₦10,000,000". */
export function kpiSummary(kpi: Kpi, short = false) {
  const target = formatKpiValue(kpi.unit, kpi.target, short);
  return kpi.actual === null
    ? `Target ${target}`
    : `${formatKpiValue(kpi.unit, kpi.actual, short)} of ${target}`;
}
