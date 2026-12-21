"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import { settingsMenu } from "@/features/app-shell/config/settings-nav";
import { focusRing } from "@/shared/ui/focus-ring";
import {
  BuildingIcon,
  HistoryIcon,
  LayersIcon,
  ReceiptIcon,
  SettingsIcon,
  ShieldCheckIcon,
  type IconComponent,
} from "@/shared/ui/icons";
import PageHeader from "@/shared/ui/page-header";

import SettingsSection from "./_components/SettingsSection";

const COMPANY_ICONS: Record<string, IconComponent> = {
  "company-profile": BuildingIcon,
  roles: ShieldCheckIcon,
  integrations: LayersIcon,
  billing: ReceiptIcon,
  "audit-logs": HistoryIcon,
};

/**
 * Settings: a card for each module's settings page (the
 * same page as the settings link in that module's panel, not a copy). The
 * company pages are in Settings' own panel beside this one; on a smaller
 * screen, where that panel is in the menu, they're cards here too. All of
 * it comes from settings-nav.ts.
 */
export default function SettingsPage() {
  const { data: session } = useSession();
  const { company, modules } = settingsMenu(session?.user?.role, session?.permissions);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Company-wide settings, plus shortcuts to each module's settings. Each module card opens the same page as the settings link in that module."
      />
      {company.length ? (
        <div className="lg:hidden">
          <SettingsSection
            title="Company"
            items={company.map((setting) => {
              const Icon = COMPANY_ICONS[setting.key] ?? SettingsIcon;
              return { title: setting.title, description: setting.description, link: setting.href, icon: <Icon /> };
            })}
          />
        </div>
      ) : null}
      {modules.length ? (
        <section aria-labelledby="settings-modules" className="flex flex-col gap-4">
          <h2 id="settings-modules" className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">
            Modules
          </h2>
          <ul className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
            {modules.map((settings) => (
              <li key={settings.key} className="flex">
                <Link
                  href={settings.tabs[0].href}
                  className={cn(
                    "flex w-full flex-col gap-2 rounded-[20px] border border-line-soft bg-white p-5 no-underline transition-colors hover:border-line",
                    focusRing,
                  )}
                >
                  <span className="text-[15px] font-semibold text-ink">{settings.module} settings</span>
                  <span className="text-sm leading-5 text-ink-2">
                    {settings.tabs.every((tab) => tab.soon)
                      ? "Coming soon"
                      : settings.tabs.map((tab) => tab.label).join(" · ")}
                  </span>
                  <span className="mt-auto pt-1 text-sm font-semibold text-primary">
                    Open <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
