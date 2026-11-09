"use client";

import * as React from "react";
import { FaArchive, FaCheck, FaClock, FaListUl, FaTasks } from "react-icons/fa";

import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";

const TABS = [
  { value: "published", label: "Active", count: "active", icon: FaListUl },
  { value: "incomplete", label: "Incomplete", count: "incomplete", icon: FaTasks },
  { value: "completed", label: "Completed", count: "completed", icon: FaCheck },
  { value: "overdue", label: "Overdue", count: "overdue", icon: FaClock },
  { value: "archived", label: "Archived", count: "archived", icon: FaArchive },
] as const;

export type TaskCounts = Partial<Record<(typeof TABS)[number]["count"], number>>;

/** Status tabs for the task lists on the dashboard and the employee portal. */
export function TaskStatusTabs({
  value,
  onChange,
  counts,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  counts?: TaskCounts;
  children: React.ReactNode;
}) {
  return (
    <Tabs value={value} onValueChange={onChange} className="space-y-4">
      <TabsList>
        {TABS.map(({ value: tab, label, count, icon: Icon }) => {
          const total = counts?.[count] ?? 0;
          return (
            <TabsTrigger key={tab} value={tab}>
              <Icon className="mr-2 h-4 w-4" />
              {label}
              {total > 0 ? (
                <span className="ml-2 rounded-full bg-[#EEF1F4] px-1.5 text-xs font-semibold text-ink-2">
                  {total}
                </span>
              ) : null}
            </TabsTrigger>
          );
        })}
      </TabsList>
      {children}
    </Tabs>
  );
}
