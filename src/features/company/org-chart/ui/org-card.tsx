"use client";

import { cn } from "@/lib/utils";
import { Avatars } from "@/shared/ui/avatars";
import { focusRing } from "@/shared/ui/focus-ring";
import { ChevronDownIcon } from "@/shared/ui/icons";

import type { OrgNode } from "../types/org-chart.type";

/** A person on the chart. The colour bar and dot mark their department; text stays ink. */
export function OrgCard({
  node,
  color,
  selected,
  dimmed,
  isMe,
  expanded,
  onSelect,
  onToggle,
}: {
  node: OrgNode;
  color?: string;
  selected: boolean;
  dimmed: boolean;
  isMe: boolean;
  expanded: boolean;
  onSelect: () => void;
  onToggle: () => void;
}) {
  const reports = node.children.length;

  return (
    <div className={cn("relative h-full transition-opacity", dimmed && "opacity-35")}>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={cn(
          "relative flex h-full w-full items-center gap-3 overflow-hidden rounded-2xl border bg-white pl-4 pr-3 text-left",
          "shadow-[0_1px_2px_rgba(20,33,43,0.05)] transition-[border-color,box-shadow] hover:shadow-[0_8px_20px_-10px_rgba(20,33,43,0.25)]",
          selected ? "border-primary ring-2 ring-primary/20" : "border-line-soft hover:border-line-strong",
          focusRing,
        )}
      >
        <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: color ?? "#DCE3E8" }} />
        <Avatars name={node.name} src={node.avatar ?? undefined} size="md" />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-sm font-semibold capitalize text-ink">{node.name}</span>
            {isMe ? (
              <span className="shrink-0 rounded-full bg-coral-soft px-1.5 py-px text-[10.5px] font-semibold text-coral-ink">You</span>
            ) : node.isDepartmentHead ? (
              <span className="shrink-0 rounded-full bg-primary-soft px-1.5 py-px text-[10.5px] font-semibold text-primary">Head</span>
            ) : null}
          </span>
          <span className="block truncate text-[12.5px] text-ink-2">{node.title || "No job title"}</span>
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[12px] text-ink-3">
            <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: color ?? "#C4CCD3" }} />
            <span className="truncate">{node.departmentName || "No department"}</span>
          </span>
        </span>
      </button>

      {reports ? (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          title={`${reports} direct, ${node.size - 1} in total`}
          aria-label={`${expanded ? "Hide" : "Show"} ${reports} direct ${reports === 1 ? "report" : "reports"}`}
          className={cn(
            "absolute -bottom-3 left-1/2 z-10 flex h-6 -translate-x-1/2 items-center gap-0.5 rounded-full border bg-white pl-2 pr-1.5 text-[12px] font-semibold tabular-nums shadow-[0_1px_3px_rgba(20,33,43,0.12)]",
            expanded ? "border-primary/40 text-primary" : "border-line-soft text-ink-2 hover:border-primary hover:text-primary",
            focusRing,
          )}
        >
          {reports}
          <ChevronDownIcon className={cn("size-3.5 transition-transform", expanded && "rotate-180")} />
        </button>
      ) : null}
    </div>
  );
}
