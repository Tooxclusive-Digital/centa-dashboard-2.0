"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";
import { ArrowLeftIcon, ChevronRightIcon, type IconComponent } from "@/shared/ui/icons";
import { useApprovalsSummary } from "@/features/approvals/hooks/use-approvals";
import { useChatUnread } from "@/features/chat/api";

import type { NavChild, NavLink, NavModule } from "../config/admin-nav";
import type { AdminNav } from "../model/use-admin-nav";
import { NAV_CHILD_ICONS } from "../config/nav-icons";

const rowBase = cn(
  "flex min-h-9 w-full items-center gap-2.5 rounded-[9px] px-2.5 text-left text-[13.5px] no-underline transition-colors",
  focusRingOnPanel,
);
const rowIdle = "font-medium text-panel-ink hover:bg-white/[0.06] hover:text-white";
const rowActive = "bg-white/10 font-semibold text-white hover:text-white";
const groupLabel =
  "mb-1 mt-3 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-panel-ink";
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
        <div
          key={section.label ?? `section-${i}`}
          // A later section with no heading (Reports) gets a line, so it doesn't read as part of the one above.
          className={cn(!section.label && i > 0 && "mt-3 border-t border-white/10 pt-3")}
        >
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
              return mod.badge === "messages" ? (
                <MessagesModuleItem key={mod.key} {...item} />
              ) : mod.badge ? (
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
  /** What the count is, for screen readers: "3 waiting". */
  countLabel?: string;
};

/** Messages, with your unread count. */
function MessagesModuleItem(props: ModuleItemProps) {
  const { data } = useChatUnread();
  return (
    <li>
      <ModuleItem {...props} count={data ?? 0} countLabel="unread" />
    </li>
  );
}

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
  countLabel = "waiting",
}: ModuleItemProps) {
  const Icon = mod.icon;
  const icon = (
    <Icon className={cn("size-[18px]", active ? "text-coral" : "text-panel-ink")} />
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
            <span className="sr-only">
              {count} {countLabel}
            </span>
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
  const backClass = cn(rowBase, rowIdle, "min-h-8 gap-2 text-[13px]");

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

      <div className="mb-1.5 mt-1 flex items-center gap-2.5 border-b border-white/10 px-2.5 pb-3 pt-1">
        <Icon className="size-[18px] text-coral" />
        <h2 id={headingId} className="font-display text-[15.5px] font-semibold tracking-[-0.01em] text-white">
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
          if (segment.kind === "group") {
            return (
              <LinkGroup
                key={`group-${segment.label}`}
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
                <span className="mx-2.5 my-1.5 block h-px bg-white/10" />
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
  | { kind: "group"; label: string; links: NavLink[] };

/**
 * A module's menu as it's drawn: a group (Settings) gathers the links under
 * its heading, always open.
 */
function segments(children: readonly NavChild[]): Segment[] {
  const out: Segment[] = [];
  let open: { label: string; links: NavLink[] } | null = null;
  const close = () => {
    if (!open) return;
    if (open.links.length) out.push({ kind: "group", label: open.label, links: open.links });
    open = null;
  };
  for (const child of children) {
    if (child.kind === "divider") {
      close();
      if (child.groups && child.label) open = { label: child.label, links: [] };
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

/** Settings: a heading with its links under it, always open. */
function LinkGroup({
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
  return (
    <li className="mt-1 flex flex-col gap-px">
      <p id={id} className="flex min-h-[34px] items-center gap-2.5 px-2.5 text-[13.5px] font-medium text-panel-ink">
        <ChildIcon icon={NAV_CHILD_ICONS[label]} active={false} />
        <span className="flex-1">{label}</span>
      </p>
      <ul aria-labelledby={id} className="ml-[19px] flex flex-col gap-px border-l border-white/10 pl-2">
        {links.map((link) => (
          <li key={link.href + link.label}>
            <ChildLink link={link} activeHref={activeHref} onNavigate={onNavigate} hideIcon />
          </li>
        ))}
      </ul>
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
        "flex min-h-[34px] items-center gap-2.5 rounded-[9px] px-2.5 text-[13.5px] no-underline transition-colors",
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
