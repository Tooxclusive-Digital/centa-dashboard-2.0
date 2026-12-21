"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import { TabbedPage } from "@/shared/ui/tabbed-page";

import { visibleSettings, type ModuleSettings } from "../config/settings-nav";

/**
 * A module's one settings page: "<Module> / Settings", the title with its
 * badge, then a tab for each part this person may open (settings-nav.ts).
 * The server's proxy already turns away anyone else; this covers a session
 * that changes while the page is open.
 */
export function SettingsFrame({ settings, children }: { settings: ModuleSettings; children: React.ReactNode }) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const visible = visibleSettings(settings, session?.user?.role, session?.permissions);
  const refused = status !== "loading" && !visible;

  useEffect(() => {
    if (refused) router.replace("/dashboard");
  }, [refused, router]);

  if (!visible) return null;

  return (
    <TabbedPage
      title={`${settings.module} settings`}
      badge="Admins and HR only"
      crumbs={[{ label: settings.module, href: settings.moduleHref }, { label: "Settings" }]}
      tabs={visible.tabs}
      tabsLabel={`${settings.module} settings`}
    >
      {children}
    </TabbedPage>
  );
}
