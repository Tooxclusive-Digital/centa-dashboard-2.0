"use client";

import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { SegmentedBar } from "@/shared/ui/segmented-bar";

export type DepartmentRow = {
  department: string;
  present: number;
  absent: number;
  rate: number;
};

const PRESENT = "#00809A";
const ABSENT = "#F2546B";

export function DepartmentAttendanceBarChart({ rows }: { rows: DepartmentRow[] }) {
  return (
    <DashboardCard
      title="By department"
      description="Days present and absent, lowest attendance first"
      action={
        <ul className="flex items-center gap-4 text-[13px] text-ink-2">
          {[
            { label: "Present", color: PRESENT },
            { label: "Absent", color: ABSENT },
          ].map(({ label, color }) => (
            <li key={label} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-2.5 rounded-full"
                style={{ backgroundColor: color }}
              />
              {label}
            </li>
          ))}
        </ul>
      }
    >
      {rows.length === 0 ? (
        <EmptyNote>No attendance recorded this month.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map(({ department, present, absent, rate }) => (
            <li
              key={department}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 md:grid-cols-[200px_minmax(0,1fr)_170px]"
            >
              <span className="min-w-0 truncate text-sm font-medium capitalize text-ink">
                {department}
              </span>
              <div className="col-span-2 row-start-2 md:col-span-1 md:row-start-auto">
                <SegmentedBar
                  label={department}
                  segments={[
                    { label: "Present", value: present, color: PRESENT },
                    { label: "Absent", value: absent, color: ABSENT },
                  ]}
                />
              </div>
              <span className="text-right text-sm tabular-nums">
                <span className="mr-2 text-[13px] text-ink-3">
                  {present} / {absent}
                </span>
                <span className="font-semibold text-ink">{rate}%</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
}
