import React from "react";
import { RecordLink } from "../records/record-link";
import { employeeBase, recordPath } from "../records/record-config";

type HistoryType = "education" | "employment";

export type HistoryItem = {
  id: string;
  type: HistoryType;
  title: string;
  institution: string;
  description?: string | null;
  startDate?: string | null; // ISO or yyyy-mm-dd
  endDate?: string | null; // ISO or yyyy-mm-dd (nullable = present)
};

function safeYear(d?: string | null) {
  if (!d) return null;
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? null : dt.getFullYear();
}

function yearRange(start?: string | null, end?: string | null) {
  const s = safeYear(start);
  const e = safeYear(end);
  if (!s && !e) return "N/A";
  if (s && !e) return `${s} – Present`;
  if (!s && e) return `… – ${e}`;
  return `${s} – ${e}`;
}

export function HistoryCard({
  history,
  employeeId,
  editBase,
}: {
  history?: HistoryItem[] | null;
  employeeId: string;
  editBase?: string;
}) {
  const base = editBase ?? employeeBase(employeeId);
  const sections: HistoryType[] = ["education", "employment"];
  const list = history ?? [];

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {sections.map((section) => {
        const items = list.filter((h) => h.type === section);

        return (
          <div
            className="flex flex-col rounded-[20px] border border-line-soft bg-white p-5 sm:p-6"
            key={section}
          >
            {/* Section Header with “Add” */}
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink first-letter:uppercase">{section}</h2>
              <RecordLink
                add
                href={recordPath(base, "history", undefined, { type: section })}
                label={`Add ${section}`}
              />
            </div>

            {/* Entries or Empty State */}
            {items.length > 0 ? (
              <div className="space-y-4 text-sm">
                {items.map((item, idx) => {
                  const isLast = idx === items.length - 1;
                  return (
                    <div key={item.id} className="flex">
                      {/* Bullet + Connector */}
                      <div className="flex flex-col items-center">
                        <span className="w-2 h-2 bg-primary rounded-full" />
                        {!isLast && <span className="flex-1 w-px bg-line" />}
                      </div>

                      {/* Content */}
                      <div className="ml-3 flex-1 space-y-1 -mt-1.5">
                        <div className="flex justify-between gap-3">
                          <p className="text-md">
                            <span className="font-semibold">{item.title}</span>
                            {item.institution ? (
                              <>
                                <span className="text-ink-3">
                                  {" "}
                                  at{" "}
                                </span>
                                {item.institution}
                              </>
                            ) : null}
                          </p>
                          {/* Edit button for each record */}
                          <RecordLink
                            href={recordPath(base, "history", item.id)}
                            label={`Edit ${item.title}`}
                          />
                        </div>
                        {item.description ? (
                          <p className="text-md">{item.description}</p>
                        ) : null}
                        <p className="text-sm text-ink-3">
                          {yearRange(item.startDate, item.endDate)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-ink-3">
                No {section} records yet.
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
