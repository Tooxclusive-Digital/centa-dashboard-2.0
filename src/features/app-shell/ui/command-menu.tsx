"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import { REPORT_AREAS, reportsFor } from "@/features/reports/config/catalog";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/dialog";
import { ArrowRightIcon } from "@/shared/ui/icons";

import { ACCOUNT_LINKS } from "../config/admin-nav";
import { COMPANY_SETTINGS, SETTINGS_HREF, canSeeCompanySetting } from "../config/settings-nav";
import type { AdminNav } from "../model/use-admin-nav";

type Entry = { label: string; href: string; keywords: string };

/**
 * ⌘K / Ctrl+K page finder over everything the user can open.
 * (People and payslip search arrives with the search API.)
 */
export function CommandMenu({
  open,
  onOpenChange,
  nav,
  showAccountLinks,
  announcementHref = "/dashboard/announcement",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  nav: AdminNav;
  showAccountLinks: boolean;
  announcementHref?: string | null;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const permissions = session?.permissions;
  const role = session?.user?.role;
  const { links, sections, rail } = nav;

  const groups = useMemo(() => {
    const byModule = new Map<string, Entry[]>();
    for (const { module, link } of links) {
      const list = byModule.get(module.label) ?? [];
      list.push({
        label: link.label === module.label ? module.label : link.label,
        href: link.href,
        // The key too, so an old name finds a renamed area ("performance" finds Growth).
        keywords: `${module.label} ${module.key} ${link.label}`,
      });
      // A page of tabs (Structure): each tab by name, so "offices" finds it.
      for (const tab of link.tabs ?? []) {
        list.push({ label: tab.label, href: tab.href, keywords: `${module.label} ${link.label} ${tab.label}` });
      }
      byModule.set(module.label, list);
    }
    // Each report by name, under Reports, so "variance" finds it.
    const reports = byModule.get("Reports");
    if (reports) {
      for (const report of reportsFor((permissions ?? []) as string[])) {
        const area = REPORT_AREAS.find((a) => a.key === report.area)?.label ?? "";
        reports.push({
          label: report.title,
          href: report.href,
          keywords: `reports ${area} ${report.description} ${report.keywords ?? ""}`,
        });
      }
    }
    const out = Array.from(byModule, ([heading, entries]) => ({ heading, entries }));

    // Each module's settings, a tab at a time, from the same config as the
    // link at the foot of its panel (the nav keeps them for admins and HR).
    for (const section of sections) {
      const settings = section.settings;
      if (!settings) continue;
      const heading = `${settings.module} settings`;
      out.push({
        heading,
        entries: settings.tabs.map((tab) => ({
          label: tab.label,
          href: tab.href,
          keywords: `${heading} settings ${settings.module} ${settings.key} ${tab.keywords ?? ""}`,
        })),
      });
    }

    const account: Entry[] = announcementHref && !rail
      ? [{ label: "Feed", href: announcementHref, keywords: "announcements news posts shoutouts celebrations" }]
      : [];
    if (showAccountLinks) {
      account.unshift({ label: "Settings", href: SETTINGS_HREF, keywords: "preferences" });
      account.push({ label: "Your profile", href: ACCOUNT_LINKS[0].href, keywords: "account name picture" });
    }
    // Settings › Company, and its pages' tabs.
    for (const setting of COMPANY_SETTINGS) {
      if (!canSeeCompanySetting(setting, role, permissions)) continue;
      account.push({ label: setting.title, href: setting.href, keywords: `settings company ${setting.keywords ?? ""}` });
      for (const tab of setting.tabs ?? []) {
        if (tab.href === setting.href) continue;
        account.push({ label: tab.label, href: tab.href, keywords: `settings ${setting.title}` });
      }
    }
    if (account.length) out.push({ heading: "Settings", entries: account });
    return out;
  }, [links, sections, rail, showAccountLinks, announcementHref, permissions, role]);

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[18%] max-w-[560px] translate-y-0 gap-0 overflow-hidden rounded-[20px] border border-line-soft p-0 shadow-[0_24px_60px_rgba(20,33,43,0.18)] [&>button]:hidden">
        <DialogTitle className="sr-only">Search Centa</DialogTitle>
        <Command className="bg-white text-ink">
          <CommandInput
            placeholder="Search pages and settings…"
            className="h-14 text-[15px] placeholder:text-ink-4"
          />
          <CommandList className="max-h-[min(420px,60vh)] p-2">
            <CommandEmpty className="py-10 text-center text-sm text-ink-3">
              No pages match that search.
            </CommandEmpty>
            {groups.map(({ heading, entries }) => (
              <CommandGroup
                key={heading}
                heading={heading}
                className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-2.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-ink-3"
              >
                {entries.map((e) => (
                  <CommandItem
                    key={e.href + e.label}
                    value={`${heading} ${e.label} ${e.keywords}`}
                    onSelect={() => go(e.href)}
                    className="group flex min-h-11 cursor-pointer items-center gap-3 rounded-[10px] px-2.5 text-sm font-medium text-ink data-[selected=true]:bg-primary-soft data-[selected=true]:text-ink"
                  >
                    <span className="flex-1">{e.label}</span>
                    <ArrowRightIcon className="size-4 text-primary opacity-0 group-data-[selected=true]:opacity-100" strokeWidth={2} />
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
