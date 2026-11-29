import { StatusBadge } from "@/shared/ui/status-badge";

import { KPI_STATUS_LABELS, type KpiStatus } from "../kpi";

const TONE = {
  achieved: "completed",
  on_track: "active",
  at_risk: "pending",
  off_track: "overdue",
} as const;

/** Achieved, on track, at risk or off track, against the time gone. */
export function KpiStatusBadge({ status, className }: { status: KpiStatus; className?: string }) {
  return <StatusBadge status={TONE[status]} label={KPI_STATUS_LABELS[status]} className={className} />;
}
