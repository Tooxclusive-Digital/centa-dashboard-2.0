"use client";

import { Checkbox } from "@/shared/ui/checkbox";
import type { OffboardingConfig } from "@/types/offboarding/offboarding.type";

import { dueLabel } from "./offboarding-dates";

type Item = OffboardingConfig["checklist"][number];

/** Which checklist templates an offboarding gets. All are ticked to start with. */
export function ChecklistPicker({
  items,
  value,
  onChange,
}: {
  items: Item[];
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const all = items.length > 0 && value.length === items.length;

  if (!items.length) {
    return (
      <p className="text-sm text-ink-3">
        No checklist items yet. Add them in offboarding settings.
      </p>
    );
  }

  return (
    <div className="flex flex-col">
      <label className="flex cursor-pointer items-center gap-3 border-b border-line-faint pb-3 text-sm font-semibold text-ink">
        <Checkbox
          checked={all ? true : value.length ? "indeterminate" : false}
          onCheckedChange={(checked) => onChange(checked === true ? items.map((i) => i.id) : [])}
        />
        {all ? "All tasks" : `${value.length} of ${items.length} tasks`}
      </label>
      <ul className="flex flex-col">
        {items.map((item) => {
          const checked = value.includes(item.id);
          return (
            <li key={item.id} className="border-b border-line-faint last:border-b-0">
              <label className="flex cursor-pointer items-start gap-3 py-3">
                <Checkbox
                  className="mt-0.5"
                  checked={checked}
                  onCheckedChange={(on) =>
                    onChange(
                      on === true
                        ? [...value, item.id]
                        : value.filter((id) => id !== item.id),
                    )
                  }
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium text-ink">{item.name}</span>
                  <span className="mt-0.5 block text-[13px] text-ink-3">
                    {item.assignee === "manager" ? "Line manager" : "HR"} ·{" "}
                    {dueLabel(item.dueOffsetDays)}
                    {item.isAssetReturnStep ? " · one task per asset they hold" : ""}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
