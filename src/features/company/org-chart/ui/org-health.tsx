"use client";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import { AlertCircleIcon } from "@/shared/ui/icons";

import type { OrgIssues } from "../types/org-chart.type";

function NameLink({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("rounded font-semibold capitalize underline decoration-current/40 underline-offset-2 hover:decoration-current", focusRing)}
    >
      {name}
    </button>
  );
}

/** Reporting lines HR should fix: a manager who has left, or a loop. */
export function OrgHealth({ issues, onSelect }: { issues: OrgIssues; onSelect: (id: string) => void }) {
  const { managerMissing, loops } = issues;
  if (!managerMissing.length && !loops.length) return null;

  const shown = managerMissing.slice(0, 3);
  return (
    <div className="flex items-start gap-3 rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning-ink">
      <AlertCircleIcon className="mt-0.5 size-[18px] shrink-0" strokeWidth={2} />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-semibold">Some reporting lines need fixing</p>
        {managerMissing.length ? (
          <p>
            {managerMissing.length === 1 ? "1 person reports" : `${managerMissing.length} people report`} to someone who’s left:{" "}
            {shown.map((node, i) => (
              <span key={node.id}>
                {i ? ", " : ""}
                <NameLink name={node.name} onClick={() => onSelect(node.id)} />
              </span>
            ))}
            {managerMissing.length > shown.length ? ` and ${managerMissing.length - shown.length} more` : ""}. They show
            at the top until they get a new manager.
          </p>
        ) : null}
        {loops.map((loop) => (
          <p key={loop[0].id}>
            Reporting loop:{" "}
            {[...loop, loop[0]].map((node, i) => (
              <span key={`${node.id}-${i}`}>
                {i ? " → " : ""}
                <NameLink name={node.name} onClick={() => onSelect(node.id)} />
              </span>
            ))}
          </p>
        ))}
      </div>
    </div>
  );
}
