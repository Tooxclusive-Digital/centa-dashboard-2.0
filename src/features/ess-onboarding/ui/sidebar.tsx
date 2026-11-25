"use client";

import { Checkbox } from "@/shared/ui/checkbox";
import { Label } from "@/shared/ui/label";
import { ChecklistItem } from "@/types/onboarding.type";

export default function EssOnboardingSidebar({
  checklist,
  currentIndex,
  jump,
  completedIds,
}: {
  checklist: ChecklistItem[];
  currentIndex: number; // 0-based index of the current step
  jump: (index: number) => void; // navigate by index
  completedIds: Set<string>; // completed step ids
}) {
  return (
    <nav className="w-72 p-4 border-r space-y-2 bg-panel hidden md:block">
      <h2 className="text-lg font-semibold mb-4 text-white">
        Your Tasks
      </h2>

      {checklist.map((item, index) => {
        const isActive = index === currentIndex;
        const isChecked = completedIds.has(item.id);

        return (
          <Label
            key={item.id}
            onClick={() => jump(index)}
            className={`cursor-pointer hover:bg-accent/50 flex items-start gap-3 rounded-lg border p-3 transition-all
              ${
                isActive
                  ? "border-primary text-white"
                  : "border-gray-200 text-white"
              }
              has-aria-checked:border-primary has-aria-checked:bg-primary
            `}
          >
            <Checkbox
              checked={isChecked}
              className="data-[state=checked]:border-success data-[state=checked]:bg-success data-[state=checked]:hover:bg-success/80 data-[state=checked]:focus:ring-success/50 data-[state=checked]:focus:ring-offset-2 data-[state=checked]:focus:ring-offset-white"
            />
            <div className="grid gap-1 font-normal">
              <p className="text-sm leading-none font-medium text-white">
                {item.title}
              </p>
            </div>
          </Label>
        );
      })}
    </nav>
  );
}
