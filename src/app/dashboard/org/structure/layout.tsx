"use client";

import { STRUCTURE_TABS } from "@/features/app-shell/config/admin-nav";
import { TabbedPage } from "@/shared/ui/tabbed-page";

/** Departments, teams and offices: how the company is organised. */
export default function StructureLayout({ children }: { children: React.ReactNode }) {
  return (
    <TabbedPage title="Structure" tabs={STRUCTURE_TABS}>
      {children}
    </TabbedPage>
  );
}
