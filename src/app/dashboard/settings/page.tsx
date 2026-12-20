"use client";

import { settingsItems } from "@/features/settings/config/settings.data";
import { PlanCard } from "@/features/settings/ui/plan-card";
import PageHeader from "@/shared/ui/page-header";

import SettingsSection from "./_components/SettingsSection";

export default function SettingsPage() {
  const grouped = settingsItems.reduce<Record<string, typeof settingsItems>>((groups, item) => {
    (groups[item.category] ??= []).push(item);
    return groups;
  }, {});

  return (
    <>
      <PageHeader title="Settings" />
      <PlanCard />
      {Object.entries(grouped).map(([category, items]) => (
        <SettingsSection key={category} title={category} items={items} />
      ))}
    </>
  );
}
