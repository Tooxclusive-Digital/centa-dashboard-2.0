"use client";

import { ROLES_SETTING } from "@/features/app-shell/config/settings-nav";
import { TabbedPage } from "@/shared/ui/tabbed-page";

/** Settings › Roles & permissions: the team and its security, and what each role may do. */
export default function RolesLayout({ children }: { children: React.ReactNode }) {
  return (
    <TabbedPage
      title={ROLES_SETTING.title}
      crumbs={[{ label: "Settings", href: "/dashboard/settings" }, { label: ROLES_SETTING.title }]}
      tabs={ROLES_SETTING.tabs ?? []}
    >
      {children}
    </TabbedPage>
  );
}
