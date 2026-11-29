"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";
import { ArrowLeftIcon, ChevronRightIcon, type IconComponent } from "@/shared/ui/icons";
import { useApprovalsSummary } from "@/features/approvals/hooks/use-approvals";

import type { NavChild, NavLink, NavModule } from "../config/admin-nav";
import type { AdminNav } from "../model/use-admin-nav";
import { NAV_CHILD_ICONS } from "../config/nav-icons";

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
 * Module list for the deep-teal sidebar. Used by the desktop sidebar and
 * the mobile drawer.
 *
 * A module with pages of its own opens in place of the list: its pages,
 * under a link back to the dashboard. Which module shows follows the page
 * you're on. In the drawer, opening a module doesn't leave the menu, and
 * the back link returns to the list.
 */
export function SidebarNav({
  nav,
  onNavigate,
  variant = "sidebar",
}: {
  nav: AdminNav;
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

  if (openModule) {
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
          {section.label ? <p className={groupLabel}>{section.label}</p> : null}

          <ul className="flex flex-col gap-0.5">
            {section.modules.map((mod) => {
              const item: ModuleItemProps = {
                mod,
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
      <ArrowLeftIcon className="size-4 text-panel-ink" />
      <span className="flex-1">{back.label}</span>
    </>
  );
  // A compact way back, so it doesn't read as one of the module's pages.
  const backClass = cn(rowBase, rowIdle, "min-h-9 gap-2 text-[13.5px]");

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
          className={backClass}
        >
          {backContent}
        </Link>
      ) : (
        <button
          type="button"
          data-nav-back=""
          onClick={back.onClick}
          className={cn(backClass, "cursor-pointer")}
        >
          {backContent}
        </button>
      )}

      <div className="mb-2 mt-1.5 flex items-center gap-3 border-b border-white/10 px-3 pb-3.5 pt-1">
        <Icon className="text-coral" />
        <h2 id={headingId} className="font-display text-[17px] font-semibold tracking-[-0.01em] text-white">
          {mod.label}
        </h2>
      </div>

      <ul aria-labelledby={headingId} className="flex flex-col gap-px">
        {segments(mod.children ?? []).map((segment, i) => {
          if (segment.kind === "link") {
            return (
              <li key={segment.link.href + segment.link.label}>
                <ChildLink link={segment.link} activeHref={activeHref} onNavigate={onNavigate} />
              </li>
            );
          }
          if (segment.kind === "tucked") {
            return (
              <TuckedGroup
                key={`tucked-${segment.label}`}
                id={`${headingId}-${i}`}
                label={segment.label}
                links={segment.links}
                activeHref={activeHref}
                onNavigate={onNavigate}
              />
            );
          }
          return (
            <li key={`divider-${i}`} aria-hidden={segment.label ? undefined : true}>
              {segment.label ? (
                <p className={groupLabel}>{segment.label}</p>
              ) : (
                <span className="mx-3 my-2 block h-px bg-white/10" />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type Segment =
  | { kind: "link"; link: NavLink }
  | { kind: "divider"; label?: string }
  | { kind: "tucked"; label: string; links: NavLink[] };

/**
 * A module's menu as it's drawn: a collapsible group (Settings, Reports)
 * gathers the links under it. With only one link, it's drawn as a plain
 * link under a rule: a toggle that opens one link only adds a click.
 */
function segments(children: readonly NavChild[]): Segment[] {
  const out: Segment[] = [];
  let open: { label: string; links: NavLink[] } | null = null;
  const close = () => {
    if (!open) return;
    if (open.links.length > 1) {
      out.push({ kind: "tucked", label: open.label, links: open.links });
    } else {
      out.push({ kind: "divider" });
      for (const link of open.links) out.push({ kind: "link", link });
    }
    open = null;
  };
  for (const child of children) {
    if (child.kind === "divider") {
      close();
      if (child.collapsible && child.label) open = { label: child.label, links: [] };
      else out.push({ kind: "divider", label: child.label });
    } else if (open) {
      (open as { links: NavLink[] }).links.push(child);
    } else {
      out.push({ kind: "link", link: child });
    }
  }
  close();
  return out;
}

/** Settings or Reports: closed until opened, or while you're on one of its pages. */
function TuckedGroup({
  id,
  label,
  links,
  activeHref,
  onNavigate,
}: {
  id: string;
  label: string;
  links: NavLink[];
  activeHref: string | null;
  onNavigate?: () => void;
}) {
  const holdsActive = links.some((link) => link.href === activeHref);
  // Your choice wins until you move into or out of the group's pages; then
  // it follows the page you're on again, so the page you're on shows.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [wasActive, setWasActive] = useState(holdsActive);
  if (wasActive !== holdsActive) {
    setWasActive(holdsActive);
    setChosen(null);
  }
  const expanded = chosen ?? holdsActive;

  return (
    <li className="mt-1.5 flex flex-col gap-px">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setChosen(!expanded)}
        className={cn(rowBase, rowIdle, "min-h-[38px] cursor-pointer gap-2.5 text-[14px]")}
      >
        <ChildIcon icon={NAV_CHILD_ICONS[label]} active={false} />
        <span className="flex-1">{label}</span>
        <ChevronRightIcon
          className={cn("size-4 opacity-70 transition-transform motion-reduce:transition-none", expanded && "rotate-90")}
          strokeWidth={2}
        />
      </button>
      {expanded ? (
        <ul id={id} className="ml-[21px] flex flex-col gap-px border-l border-white/10 pl-2">
          {links.map((link) => (
            <li key={link.href + link.label}>
              <ChildLink link={link} activeHref={activeHref} onNavigate={onNavigate} hideIcon />
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function ChildLink({
  link,
  activeHref,
  onNavigate,
  hideIcon = false,
}: {
  link: NavLink;
  activeHref: string | null;
  onNavigate?: () => void;
  /** Inside a group, the rule beside the links does the work of the icons. */
  hideIcon?: boolean;
}) {
  const active = activeHref === link.href;
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        "flex min-h-[38px] items-center gap-2.5 rounded-[10px] px-3 text-[14px] no-underline transition-colors",
        focusRingOnPanel,
        active
          ? "bg-white/10 font-semibold text-white hover:text-white"
          : "font-medium text-panel-ink hover:bg-white/[0.06] hover:text-white",
      )}
    >
      {hideIcon ? null : <ChildIcon icon={link.icon ?? NAV_CHILD_ICONS[link.label]} active={active} />}
      {link.label}
    </Link>
  );
}

/** The item's icon, coral when it's the page you're on; a dot if it has none. */
function ChildIcon({ icon: Icon, active }: { icon?: IconComponent; active: boolean }) {
  if (!Icon) {
    return (
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", active ? "bg-coral" : "bg-transparent")}
      />
    );
  }
  return (
    <Icon
      className={cn("size-[18px]", active ? "text-coral" : "text-panel-ink/80")}
      strokeWidth={active ? 2 : 1.8}
    />
  );
}
