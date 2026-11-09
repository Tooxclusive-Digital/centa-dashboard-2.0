"use client";

import { cn } from "@/lib/utils";
import { Avatars } from "@/shared/ui/avatars";
import { focusRing } from "@/shared/ui/focus-ring";
import { ChevronRightIcon } from "@/shared/ui/icons";

import type { OrgNode } from "../types/org-chart.type";

function visibleRows(roots: OrgNode[], expanded: Set<string>) {
  const rows: OrgNode[] = [];
  const stack = [...roots].reverse();
  while (stack.length) {
    const node = stack.pop()!;
    rows.push(node);
    if (expanded.has(node.id)) stack.push(...[...node.children].reverse());
  }
  return rows;
}

/** The same tree as an outline: easier on a phone and with a screen reader. */
export function OrgList({
  roots,
  expanded,
  selectedId,
  meId,
  colorOf,
  dimmed,
  onToggle,
  onSelect,
}: {
  roots: OrgNode[];
  expanded: Set<string>;
  selectedId: string | null;
  meId?: string;
  colorOf: (node: OrgNode) => string | undefined;
  dimmed: (node: OrgNode) => boolean;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
}) {
  const rows = visibleRows(roots, expanded);

  return (
    <ul role="tree" aria-label="Organisation" className="h-full overflow-y-auto bg-white">
      {rows.map((node) => {
        const open = expanded.has(node.id);
        const reports = node.children.length;
        return (
          <li
            key={node.id}
            role="treeitem"
            aria-level={node.depth + 1}
            aria-expanded={reports ? open : undefined}
            aria-selected={selectedId === node.id}
            className={cn(
              "flex items-center gap-1 border-b border-[#EEF1F3] pr-3",
              selectedId === node.id && "bg-primary-soft/60",
              dimmed(node) && "opacity-40",
            )}
            style={{ paddingLeft: 8 + Math.min(node.depth, 8) * 20 }}
          >
            {reports ? (
              <button
                type="button"
                onClick={() => onToggle(node.id)}
                aria-label={`${open ? "Hide" : "Show"} ${reports} direct reports`}
                className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-[#F2F6F7]", focusRing)}
              >
                <ChevronRightIcon className={cn("size-4 transition-transform", open && "rotate-90")} />
              </button>
            ) : (
              <span className="size-8 shrink-0" />
            )}
            <button
              type="button"
              onClick={() => onSelect(node.id)}
              className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-lg py-2.5 text-left", focusRing)}
            >
              <Avatars name={node.name} src={node.avatar ?? undefined} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-semibold capitalize text-ink">{node.name}</span>
                  {node.id === meId ? (
                    <span className="shrink-0 rounded-full bg-coral-soft px-1.5 text-[10.5px] font-semibold text-coral-ink">You</span>
                  ) : null}
                </span>
                <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-ink-3">
                  <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: colorOf(node) ?? "#C4CCD3" }} />
                  <span className="truncate">{[node.title, node.departmentName].filter(Boolean).join(" · ") || "No job title"}</span>
                </span>
              </span>
              {reports ? (
                <span className="shrink-0 text-[12.5px] tabular-nums text-ink-3">
                  {reports} · {node.size - 1}
                </span>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
