"use client";

import { settingsItems } from "@/features/settings/config/settings.data";
import PageHeader from "@/shared/ui/page-header";

import SettingsSection from "./_components/SettingsSection";

export default function SettingsPage() {
  const grouped = settingsItems.reduce<Record<string, typeof settingsItems>>((groups, item) => {
    (groups[item.category] ??= []).push(item);
    return groups;
  }, {});

  return (
    <>
      <PageHeader title="Settings" description="Your account, your company and who can do what." />
      {Object.entries(grouped).map(([category, items]) => (
        <SettingsSection key={category} title={category} items={items} />
      ))}
    </>
  );
}
