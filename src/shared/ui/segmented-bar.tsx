"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/ui/tooltip";

export type Segment = { label: string; value: number; color: string };

const totalOf = (segments: Segment[]) =>
  segments.reduce((sum, s) => sum + s.value, 0);

const percentOf = (value: number, total: number) =>
  total ? Math.round((value / total) * 100) : 0;

/** One part-to-whole bar. Every value is also listed in SegmentLegend. */
export function SegmentedBar({
  label,
  segments,
}: {
  label: string;
  segments: Segment[];
}) {
  const total = totalOf(segments);
  const summary = segments.map((s) => `${s.label} ${s.value}`).join(", ");

  return (
    <div
      role="img"
      aria-label={`${label}: ${summary}`}
      className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-[#EDF0F2]"
    >
      {segments
        .filter((s) => s.value > 0)
        .map((s) => (
          <Tooltip key={s.label}>
            <TooltipTrigger asChild>
              <div
                className="h-full min-w-1"
                style={{ flex: `${s.value} 1 0%`, backgroundColor: s.color }}
              />
            </TooltipTrigger>
            <TooltipContent>
              {s.label}: {s.value} ({percentOf(s.value, total)}%)
            </TooltipContent>
          </Tooltip>
        ))}
    </div>
  );
}

export function SegmentLegend({ segments }: { segments: Segment[] }) {
  const total = totalOf(segments);

  return (
    <ul className="flex flex-col">
      {segments.map((s) => (
        <li
          key={s.label}
          className="flex items-center gap-2.5 border-t border-[#EEF1F3] py-2.5 text-sm first:border-t-0 first:pt-0 last:pb-0"
        >
          <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: s.color }}
          />
          <span className="min-w-0 flex-1 truncate text-ink-2">{s.label}</span>
          <span className="font-semibold tabular-nums text-ink">{s.value}</span>
          <span className="w-10 text-right text-[13px] tabular-nums text-ink-3">
            {percentOf(s.value, total)}%
          </span>
        </li>
      ))}
    </ul>
  );
}
