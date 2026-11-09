"use client";

import { useState } from "react";
import Link from "next/link";

import type { NavModule } from "@/features/app-shell/config/admin-nav";
import { logOut } from "@/features/app-shell/ui/account-menu";
import type { AdminNav } from "@/features/app-shell/model/use-admin-nav";
import { WorkspaceSwitch } from "@/features/app-shell/ui/workspace-switch";
import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import {
  ChecklistIcon,
  LogOutIcon,
  MessageIcon,
  MoreHorizontalIcon,
  TargetIcon,
  type IconComponent,
} from "@/shared/ui/icons";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/shared/ui/sheet";

/** Pinned to the bar, in order. Everything else lives under More. */
const TAB_KEYS = ["home", "timesheet", "leave", "profile"];

/** Sub-pages share their module's icon unless they have their own here. */
const CHILD_ICONS: Record<string, IconComponent> = {
  "/ess/performance/goals": TargetIcon,
  "/ess/performance/feedback": MessageIcon,
  "/ess/performance/reviews": ChecklistIcon,
};

const tabClass = cn(
  "flex min-h-[60px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[11.5px] no-underline transition-colors",
  focusRing,
);

function TabContent({
  icon: Icon,
  label,
  active,
}: {
  icon: IconComponent;
  label: string;
  active: boolean;
}) {
  return (
    <>
      <span
        className={cn(
          "flex h-8 w-14 items-center justify-center rounded-full transition-colors",
          active ? "bg-primary-soft text-primary" : "text-ink-3",
        )}
      >
        <Icon className="size-[22px]" strokeWidth={active ? 2.1 : 1.8} />
      </span>
      <span className={active ? "font-semibold text-primary" : "font-medium text-ink-3"}>
        {label}
      </span>
    </>
  );
}

/** App-style bottom navigation with a More sheet, below 1024px. */
export function EssTabBar({ nav }: { nav: AdminNav }) {
  const [moreOpen, setMoreOpen] = useState(false);

  const modules = nav.sections.flatMap((section) => section.modules);
  const tabs = TAB_KEYS.flatMap((key) => modules.filter((mod) => mod.key === key));
  const pinned = new Set(tabs.map((tab) => tab.key));
  const moreActive = nav.activeModuleKey !== null && !pinned.has(nav.activeModuleKey);

  const tilesFor = (mod: NavModule) =>
    mod.children
      ? mod.children.flatMap((child) =>
          child.kind === "link"
            ? [{ label: child.label, href: child.href, icon: CHILD_ICONS[child.href] ?? mod.icon }]
            : [],
        )
      : [{ label: mod.label, href: mod.href, icon: mod.icon }];

  const moreSections = nav.sections.flatMap((section) => {
    const tiles = section.modules
      .filter((mod) => !pinned.has(mod.key))
      .flatMap(tilesFor);
    return tiles.length ? [{ label: section.label ?? "More", tiles }] : [];
  });

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line-soft bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div
        className="mx-auto grid max-w-[640px] px-1.5"
        style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}
      >
        {tabs.map((tab) => {
          const active = nav.activeModuleKey === tab.key;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={tabClass}
            >
              <TabContent icon={tab.icon} label={tab.label} active={active} />
            </Link>
          );
        })}

        <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
          <SheetTrigger className={tabClass}>
            <TabContent icon={MoreHorizontalIcon} label="More" active={moreActive} />
          </SheetTrigger>

          <SheetContent
            side="bottom"
            className="no-scrollbar max-h-[85dvh] overflow-y-auto rounded-t-[24px] border-0 px-4 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3"
          >
            <span aria-hidden="true" className="mx-auto mb-3 block h-1 w-10 rounded-full bg-line" />
            <SheetTitle className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
              More
            </SheetTitle>

            <div className="mt-4 flex flex-col gap-5">
              {moreSections.map(({ label, tiles }) => (
                <section key={label} aria-label={label}>
                  <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-3">
                    {label}
                  </h3>
                  <ul className="grid grid-cols-4 gap-x-1 gap-y-3">
                    {tiles.map(({ label: tileLabel, href, icon: Icon }) => (
                      <li key={href}>
                        <Link
                          href={href}
                          onClick={() => setMoreOpen(false)}
                          aria-current={nav.activeHref === href ? "page" : undefined}
                          className={cn(
                            "flex flex-col items-center gap-2 rounded-xl py-1 text-center no-underline",
                            focusRing,
                          )}
                        >
                          <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                            <Icon className="size-[22px]" />
                          </span>
                          <span className="text-xs font-medium leading-tight text-ink">
                            {tileLabel}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}

              <div className="flex flex-col gap-3 border-t border-[#EEF1F3] pt-4">
                <WorkspaceSwitch className="flex w-fit" />
                <button
                  type="button"
                  onClick={() => void logOut()}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl text-sm font-semibold text-[#B32638]",
                    focusRing,
                  )}
                >
                  <LogOutIcon className="size-[18px]" />
                  Log out
                </button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
