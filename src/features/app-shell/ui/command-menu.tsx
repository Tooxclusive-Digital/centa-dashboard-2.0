"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import { REPORT_AREAS, reportsFor } from "@/features/reports/config/catalog";
import { settingsItems } from "@/features/settings/config/settings.data";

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

  const groups = useMemo(() => {
    const byModule = new Map<string, Entry[]>();
    for (const { module, link } of nav.links) {
      const list = byModule.get(module.label) ?? [];
      list.push({
        label: link.label === module.label ? module.label : link.label,
        href: link.href,
        keywords: `${module.label} ${link.label}`,
      });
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
    const settings: Entry[] = announcementHref
      ? [{ label: "Feed", href: announcementHref, keywords: "announcements news posts shoutouts celebrations" }]
      : [];
    if (showAccountLinks) {
      settings.unshift({ label: "Settings", href: "/dashboard/settings", keywords: "preferences" });
      for (const l of ACCOUNT_LINKS) {
        settings.push({ label: l.label, href: l.href, keywords: "account settings" });
      }
      // The rest of Settings, such as Asset approvals, which is in no menu.
      for (const item of settingsItems) {
        if (settings.some((entry) => entry.href === item.link)) continue;
        settings.push({
          label: item.title,
          href: item.link,
          keywords: `settings ${item.category} ${item.description}`,
        });
      }
    }
    if (settings.length) out.push({ heading: "Account", entries: settings });
    return out;
  }, [nav.links, showAccountLinks, announcementHref, permissions]);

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
