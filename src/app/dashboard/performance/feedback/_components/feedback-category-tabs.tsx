"use client";

import * as React from "react";
import { FaArchive, FaUser, FaUserFriends, FaUserTie, FaUsers } from "react-icons/fa";

import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";

const TABS = [
  { value: "all", label: "All", icon: FaUsers },
  { value: "peer", label: "Peer", icon: FaUserFriends },
  { value: "self", label: "Self", icon: FaUser },
  { value: "employee_to_manager", label: "Employee", icon: FaUser },
  { value: "manager_to_employee", label: "Manager", icon: FaUserTie },
  { value: "archived", label: "Archived", icon: FaArchive },
] as const;

export type FeedbackTab = (typeof TABS)[number]["value"];
export type FeedbackCounts = Partial<Record<FeedbackTab, number>>;

/** Category tabs for feedback on the dashboard and the employee portal. */
export function FeedbackCategoryTabs({
  value,
  onChange,
  counts,
  children,
}: {
  value: FeedbackTab;
  onChange: (value: FeedbackTab) => void;
  counts?: FeedbackCounts;
  children: React.ReactNode;
}) {
  return (
    <Tabs
      value={value}
      onValueChange={(next) => onChange(next as FeedbackTab)}
      className="space-y-4"
    >
      <TabsList>
        {TABS.map(({ value: tab, label, icon: Icon }) => {
          const total = counts?.[tab] ?? 0;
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
