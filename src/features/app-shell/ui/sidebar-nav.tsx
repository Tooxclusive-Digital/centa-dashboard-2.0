"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";
import { ArrowLeftIcon, ChevronRightIcon } from "@/shared/ui/icons";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useApprovalsSummary } from "@/features/approvals/hooks/use-approvals";

import type { NavLink, NavModule } from "../config/admin-nav";
import type { AdminNav } from "../model/use-admin-nav";

const rowBase = cn(
  "flex min-h-[42px] w-full items-center gap-3 rounded-[10px] px-3 text-left text-[14.5px] no-underline transition-colors",
  focusRingOnPanel,
);
const rowIdle = "font-medium text-panel-ink hover:bg-white/[0.06] hover:text-white";
const rowActive = "bg-white/10 font-semibold text-white hover:text-white";
const groupLabel =
  "mb-1.5 mt-3.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-panel-ink";
// A short slide as one list replaces the other; none for reduced motion.
const slideIn = "animate-in fade-in-0 duration-150 motion-reduce:animate-none";

/** Where a module opens: its landing page, or its first page this person can see. */
function landingHref(mod: NavModule) {
  const links = (mod.children ?? []).filter(
    (child): child is NavLink => child.kind === "link",
  );
  if (!links.length || links.some((l) => l.href === mod.href)) return mod.href;
  return (links.find((l) => !l.isChecklist) ?? links[0]).href;
}

/**
 * Module list for the deep-teal sidebar. Used by the desktop sidebar
 * (expanded or collapsed to an icon rail) and the mobile drawer.
 *
 * A module with pages of its own opens in place of the list: its pages,
 * under a link back to the dashboard. Which module shows follows the page
 * you're on. In the drawer, opening a module doesn't leave the menu, and
 * the back link returns to the list.
 */
export function SidebarNav({
  nav,
  collapsed = false,
  onNavigate,
  variant = "sidebar",
}: {
  nav: AdminNav;
  collapsed?: boolean;
  /** Called after a link is followed (closes the mobile drawer). */
  onNavigate?: () => void;
  variant?: "sidebar" | "drawer";
}) {
  const { sections, activeModuleKey, activeHref } = nav;
  const modules = useMemo(() => sections.flatMap((s) => s.modules), [sections]);
  // The first module is the workspace home: Dashboard, or Home in the portal.
  const home = modules[0];
  const opensInPlace = (key: string | null) =>
    key && modules.find((m) => m.key === key)?.children?.length ? key : null;

  // The module showing: follows the route; a click switches at once,
  // before the new page has loaded. `motion` is set only when you switch,
  // so nothing slides on page load.
  const [view, setView] = useState<{
    route: string | null;
    key: string | null;
    motion: "in" | "out" | null;
  }>(() => ({ route: activeModuleKey, key: opensInPlace(activeModuleKey), motion: null }));
  if (view.route !== activeModuleKey) {
    const key = opensInPlace(activeModuleKey);
    setView({ route: activeModuleKey, key, motion: key === view.key ? view.motion : null });
  }
  const openModule = modules.find((m) => m.key === view.key);

  // Keyboard focus follows the switch: into the module, or back to it.
  const navRef = useRef<HTMLElement>(null);
  const focusAfterSwitch = useRef<string | null>(null);
  useEffect(() => {
    const target = focusAfterSwitch.current;
    if (!target) return;
    focusAfterSwitch.current = null;
    navRef.current
      ?.querySelector<HTMLElement>(
        target === "back" ? "[data-nav-back]" : `[data-nav-module="${target}"]`,
      )
      ?.focus({ preventScroll: true });
  }, [view.key]);

  const open = (key: string) => {
    focusAfterSwitch.current = "back";
    setView((v) => ({ ...v, key, motion: "in" }));
  };
  const back = () => {
    focusAfterSwitch.current = view.key;
    setView((v) => ({ ...v, key: null, motion: "out" }));
  };

  if (openModule && !collapsed) {
    return (
      <nav key={`module-${openModule.key}`} ref={navRef} aria-label="Main" className="flex flex-col">
        <ModuleView
          mod={openModule}
          animate={view.motion === "in"}
          activeHref={activeHref}
          back={
            variant === "drawer"
              ? { label: "Main menu", onClick: back }
              : { label: home?.label ?? "Dashboard", href: home?.href ?? "/dashboard", onClick: back }
          }
          onNavigate={onNavigate}
        />
      </nav>
    );
  }

  return (
    <nav
      key="modules"
      ref={navRef}
      aria-label="Main"
      className={cn("flex flex-col", view.motion === "out" && `${slideIn} slide-in-from-left-2`)}
    >
      {sections.map((section, i) => (
        <div key={section.label ?? `section-${i}`}>
          {section.label ? (
            collapsed ? (
              <hr className="mx-auto my-3 w-8 border-white/10" />
            ) : (
              <p className={groupLabel}>{section.label}</p>
            )
          ) : null}

          <ul className="flex flex-col gap-0.5">
            {section.modules.map((mod) => {
              const item: ModuleItemProps = {
                mod,
                collapsed,
                active: activeModuleKey === mod.key,
                variant,
                onOpen: () => open(mod.key),
                onNavigate,
              };
              return mod.badge ? (
                <LiveModuleItem key={mod.key} {...item} />
              ) : (
                <li key={mod.key}>
                  <ModuleItem {...item} />
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

type ModuleItemProps = {
  mod: NavModule;
  collapsed: boolean;
  active: boolean;
  variant: "sidebar" | "drawer";
  /** Shows the module's pages in place of the list. */
  onOpen: () => void;
  onNavigate?: () => void;
  count?: number;
};

/** Only for people it applies to: those with reports, or something to approve. */
function LiveModuleItem(props: ModuleItemProps) {
  const { data } = useApprovalsSummary();
  const isApprovals = props.mod.badge === "approvals";
  if (!(isApprovals ? data?.relevant : data?.hasTeam)) return null;
  return (
    <li>
      <ModuleItem {...props} count={isApprovals ? data?.count : 0} />
    </li>
  );
}

function ModuleItem({
  mod,
  collapsed,
  active,
  variant,
  onOpen,
  onNavigate,
  count = 0,
}: ModuleItemProps) {
  const Icon = mod.icon;
  const icon = (
    <Icon className={cn(active ? "text-coral" : "text-panel-ink")} />
  );

  // Icon rail: every module is a link to its landing page, named by a tooltip.
  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            href={landingHref(mod)}
            aria-label={count ? `${mod.label}, ${count} waiting` : mod.label}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={cn(
              "relative mx-auto flex size-11 items-center justify-center rounded-xl transition-colors",
              focusRingOnPanel,
              active ? "bg-white/10" : "hover:bg-white/[0.06]",
            )}
          >
            {icon}
            {count ? (
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 size-2 rounded-full bg-coral"
              />
            ) : null}
          </Link>
        </TooltipTrigger>
        <TooltipContent
          side="right"
          sideOffset={10}
          className="rounded-lg bg-ink px-3 py-2 text-[13px] font-semibold text-white"
        >
          {mod.label}
        </TooltipContent>
      </Tooltip>
    );
  }

  if (!mod.children) {
    return (
      <Link
        href={mod.href}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
        className={cn(rowBase, active ? rowActive : rowIdle)}
      >
        {icon}
        <span className="flex-1">{mod.label}</span>
        {count ? (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1.5 text-[11.5px] font-semibold tabular-nums text-white">
            <span className="sr-only">{count} waiting</span>
            <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
          </span>
        ) : null}
      </Link>
    );
  }

  const content = (
    <>
      {icon}
      <span className="flex-1">{mod.label}</span>
      <ChevronRightIcon className="size-4 opacity-70" strokeWidth={2} />
    </>
  );
  const className = cn(rowBase, "cursor-pointer", active ? rowActive : rowIdle);

  // In the drawer, opening a module keeps the menu open so you can pick a page.
  return variant === "drawer" ? (
    <button type="button" data-nav-module={mod.key} onClick={onOpen} className={className}>
      {content}
    </button>
  ) : (
    <Link
      href={landingHref(mod)}
      data-nav-module={mod.key}
      aria-current={active ? "page" : undefined}
      onClick={onOpen}
      className={className}
    >
      {content}
    </Link>
  );
}

/** One module's pages, in place of the module list. */
function ModuleView({
  mod,
  animate,
  activeHref,
  back,
  onNavigate,
}: {
  mod: NavModule;
  /** Slide in: it was just opened. */
  animate: boolean;
  activeHref: string | null;
  back: { label: string; href?: string; onClick: () => void };
  onNavigate?: () => void;
}) {
  const Icon = mod.icon;
  const headingId = `nav-${mod.key}`;
  const backContent = (
    <>
      <ArrowLeftIcon className="text-panel-ink" />
      <span className="flex-1">{back.label}</span>
    </>
  );

  return (
    <div className={cn("flex flex-col", animate && `${slideIn} slide-in-from-right-2`)}>
      {back.href ? (
        <Link
          href={back.href}
          data-nav-back=""
          onClick={() => {
            back.onClick();
            onNavigate?.();
          }}
          className={cn(rowBase, rowIdle)}
        >
          {backContent}
        </Link>
      ) : (
        <button
          type="button"
          data-nav-back=""
          onClick={back.onClick}
          className={cn(rowBase, rowIdle, "cursor-pointer")}
        >
          {backContent}
        </button>
      )}

      <div className="mb-1 mt-4 flex items-center gap-3 px-3">
        <Icon className="text-coral" />
        <h2 id={headingId} className="font-display text-[17px] font-semibold tracking-[-0.01em] text-white">
          {mod.label}
        </h2>
      </div>

      <ul aria-labelledby={headingId} className="flex flex-col gap-px">
        {(mod.children ?? []).map((child, i) =>
          child.kind === "divider" ? (
            <li key={`divider-${i}`} aria-hidden={child.label ? undefined : true}>
              {child.label ? (
                <p className={groupLabel}>{child.label}</p>
              ) : (
                <span className="mx-3 my-2 block h-px bg-white/10" />
              )}
            </li>
          ) : (
            <li key={child.href + child.label}>
              <Link
                href={child.href}
                aria-current={activeHref === child.href ? "page" : undefined}
                onClick={onNavigate}
                className={cn(
                  "flex min-h-[38px] items-center gap-2.5 rounded-[10px] px-3 text-[14px] no-underline transition-colors",
                  focusRingOnPanel,
                  activeHref === child.href
                    ? "bg-white/10 font-semibold text-white hover:text-white"
                    : "font-medium text-panel-ink hover:bg-white/[0.06] hover:text-white",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-1.5 shrink-0 rounded-full",
                    activeHref === child.href ? "bg-coral" : "bg-transparent",
                  )}
                />
                {child.label}
              </Link>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
