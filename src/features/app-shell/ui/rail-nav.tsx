"use client";

import { Fragment, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { MouseEvent, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { CENTA_LOGO_SRC } from "@/shared/constants/brand";
import { focusRing, focusRingOnPanel } from "@/shared/ui/focus-ring";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  SettingsIcon,
  SidebarCollapseIcon,
  SidebarExpandIcon,
} from "@/shared/ui/icons";
import { useApprovalsSummary } from "@/features/approvals/hooks/use-approvals";
import type { ApprovalsSummary } from "@/features/approvals/types";
import { useChatUnread } from "@/features/chat/api";

import type { NavArea, NavChild, NavLink, NavModule, NavSection } from "../config/admin-nav";
import type { AdminNav } from "../model/use-admin-nav";
import { landingHref } from "./sidebar-nav";

/**
 * The dashboard's menu, in two levels: a deep-teal rail of areas (Home,
 * People, Pay…) and, beside it, a panel with the pages of the area you're in.
 * An area with one page of its own (Home, Reports) is a plain link. A line
 * in the rail parts your own areas from the company's, and those from
 * Reports; Settings sits at the foot. Messages is in the top bar instead
 * (TopBarAreas).
 *
 * On the desktop the panel follows the page you're on, switches at once when
 * you pick another area, and can be hidden for a wider page. In the mobile
 * drawer, picking an area shows its pages without leaving the menu.
 */

const SETTINGS_HREF = "/dashboard/settings";

/* ------------------------------------------------------------------ areas */

function isArea(section: NavSection): section is NavArea {
  return Boolean(section.key && section.label && section.icon);
}

/** The areas drawn in the rail: all but those in the top bar (Messages). */
function railAreas(sections: NavSection[]) {
  return sections.filter(isArea).filter((area) => !area.topBar);
}

/** The area holding the page you're on. */
function areaOf(areas: NavArea[], moduleKey: string | null) {
  if (!moduleKey) return null;
  return areas.find((area) => area.modules.some((mod) => mod.key === moduleKey)) ?? null;
}

/** One page of its own and nothing under it: a link, with no panel. */
function isDirect(area: NavArea) {
  return area.modules.length === 1 && !area.modules[0].children?.length;
}

/** Where an area opens: its first module that everyone has (People opens on Employees, not My team). */
function areaHref(area: NavArea) {
  return landingHref(area.modules.find((mod) => !mod.badge) ?? area.modules[0]);
}

/** A plain left click, not one that opens a new tab or window. */
function isPlainClick(e: MouseEvent) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

/* ----------------------------------------------- the panel, hidden or not */

const PANEL_KEY = "centa.navPanelHidden";
const panelListeners = new Set<() => void>();
// Where the browser won't keep it (private windows), it lasts the visit.
let panelHiddenInMemory = false;

function readPanelHidden() {
  try {
    return window.localStorage.getItem(PANEL_KEY) === "1";
  } catch {
    return panelHiddenInMemory;
  }
}

function setPanelHidden(hidden: boolean) {
  panelHiddenInMemory = hidden;
  try {
    if (hidden) window.localStorage.setItem(PANEL_KEY, "1");
    else window.localStorage.removeItem(PANEL_KEY);
  } catch {
    // Kept in memory instead.
  }
  panelListeners.forEach((listener) => listener());
}

function subscribePanel(listener: () => void) {
  panelListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    panelListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Shown until hidden; remembered on this browser. */
function usePanelHidden() {
  return useSyncExternalStore(subscribePanel, readPanelHidden, () => false);
}

/* --------------------------------------------------------- desktop sidebar */

export function RailSidebar({
  nav,
  homeHref,
  isFullAdmin,
}: {
  nav: AdminNav;
  homeHref: string;
  isFullAdmin: boolean;
}) {
  const areas = useMemo(() => railAreas(nav.sections), [nav.sections]);
  const current = areaOf(areas, nav.activeModuleKey);

  // A picked area shows at once, before its page has loaded; then the
  // panel follows the page again.
  const [picked, setPicked] = useState<{ key: string; from: string | null } | null>(null);
  const pickedArea =
    picked && picked.from === nav.activeModuleKey
      ? areas.find((area) => area.key === picked.key)
      : undefined;
  const shown = pickedArea ?? current;

  const hidden = usePanelHidden();
  const hasPanel = Boolean(shown && !isDirect(shown));

  // Keyboard focus moves to whichever button replaces the one just pressed.
  const navRef = useRef<HTMLElement>(null);
  const focusAfter = useRef<"show" | "hide" | null>(null);
  useEffect(() => {
    const target = focusAfter.current;
    if (!target) return;
    focusAfter.current = null;
    navRef.current?.querySelector<HTMLElement>(`[data-nav-${target}]`)?.focus();
  }, [hidden]);

  const pick = (area: NavArea, e: MouseEvent) => {
    if (isDirect(area) || !isPlainClick(e)) return;
    setPanelHidden(false);
    if (area.key === current?.key) {
      // Already here: bring its pages back, and stay on this one.
      e.preventDefault();
      setPicked(null);
      return;
    }
    setPicked({ key: area.key, from: nav.activeModuleKey });
  };

  return (
    <aside aria-label="Main navigation" className="sticky top-0 hidden h-dvh shrink-0 lg:flex">
      <nav ref={navRef} aria-label="Main" className="flex h-full">
        <Rail
          areas={areas}
          activeKey={shown?.key ?? null}
          homeHref={homeHref}
          isFullAdmin={isFullAdmin}
          renderItem={(area, item) => (
            <Link
              href={areaHref(area)}
              aria-current={area.key === shown?.key ? (isDirect(area) ? "page" : "true") : undefined}
              onClick={(e) => pick(area, e)}
              className={item.className}
            >
              {item.content}
            </Link>
          )}
          footer={
            hasPanel && hidden ? (
              <button
                type="button"
                data-nav-show=""
                onClick={() => {
                  focusAfter.current = "hide";
                  setPanelHidden(false);
                }}
                aria-label="Show menu"
                className={cn(railItem, railIdle, "cursor-pointer")}
              >
                <SidebarExpandIcon className="size-5" />
                <span>Menu</span>
              </button>
            ) : null
          }
        />
        {shown && hasPanel && !hidden ? (
          <AreaPanel
            area={shown}
            nav={nav}
            onHide={() => {
              focusAfter.current = "show";
              setPanelHidden(true);
            }}
          />
        ) : null}
      </nav>
    </aside>
  );
}

/* ------------------------------------------------------------ mobile drawer */

export function RailDrawer({
  nav,
  homeHref,
  isFullAdmin,
  onNavigate,
}: {
  nav: AdminNav;
  homeHref: string;
  isFullAdmin: boolean;
  /** Called after a link is followed: closes the drawer. */
  onNavigate: () => void;
}) {
  const areas = useMemo(() => railAreas(nav.sections), [nav.sections]);
  const current = areaOf(areas, nav.activeModuleKey);
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  // The area you picked, else the one you're in, else the first with pages
  // that everyone sees.
  const shown =
    areas.find((area) => area.key === pickedKey) ??
    (current && !isDirect(current)
      ? current
      : areas.find((area) => !isDirect(area) && !relevanceOf(area)));

  return (
    <nav aria-label="Main" className="flex min-h-0 flex-1">
      <Rail
        areas={areas}
        activeKey={shown?.key ?? null}
        homeHref={homeHref}
        isFullAdmin={isFullAdmin}
        onNavigate={onNavigate}
        renderItem={(area, item) =>
          isDirect(area) ? (
            <Link href={area.modules[0].href} onClick={onNavigate} className={item.className}>
              {item.content}
            </Link>
          ) : (
            <button
              type="button"
              aria-pressed={area.key === shown?.key}
              onClick={() => setPickedKey(area.key)}
              className={cn(item.className, "cursor-pointer")}
            >
              {item.content}
            </button>
          )
        }
      />
      {shown ? (
        <AreaPanel
          area={shown}
          nav={nav}
          onNavigate={onNavigate}
          // Room for the drawer's close button.
          headerClassName="pr-12"
          className="w-auto min-w-0 flex-1 border-r-0"
        />
      ) : null}
    </nav>
  );
}

/* --------------------------------------------------------------------- rail */

const railItem = cn(
  "relative flex w-full flex-col items-center gap-1 rounded-[10px] px-0.5 pb-1.5 pt-2 text-center text-[10.5px] leading-tight no-underline transition-colors",
  focusRingOnPanel,
);
const railIdle = "font-medium text-panel-ink hover:bg-white/[0.07] hover:text-white";
const railActive = "bg-white/[0.13] font-semibold text-white hover:text-white";

function Rail({
  areas,
  activeKey,
  homeHref,
  isFullAdmin,
  onNavigate,
  renderItem,
  footer,
}: {
  areas: NavArea[];
  activeKey: string | null;
  homeHref: string;
  isFullAdmin: boolean;
  onNavigate?: () => void;
  renderItem: (area: NavArea, item: { className: string; content: ReactNode }) => ReactNode;
  footer?: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const onSettings = pathname === SETTINGS_HREF || pathname.startsWith(SETTINGS_HREF + "/");
  // Org, for someone who sees neither the staff nor Culture, holds only
  // Approvals and My team, so it shows only to people those apply to. The
  // lines go by what's left, so a hidden area never takes a band's line.
  const { data: summary } = useApprovalsSummary();
  const shown = areas.filter((area) => {
    const onlyFor = relevanceOf(area);
    return !onlyFor || onlyFor.some((badge) => appliesTo(badge, summary));
  });

  return (
    <div className="no-scrollbar flex w-[76px] shrink-0 flex-col items-center gap-0.5 overflow-y-auto bg-nav px-2 pb-3">
      <Link
        href={homeHref}
        onClick={onNavigate}
        className={cn("mb-1.5 flex h-14 shrink-0 items-center justify-center rounded-lg px-1", focusRingOnPanel)}
      >
        <Image src={CENTA_LOGO_SRC} alt="Centa home" width={56} height={19} priority className="h-[19px] w-auto" />
      </Link>

      <ul aria-label="Areas" className="flex w-full flex-col gap-0.5">
        {shown.map((area, i) => {
          const active = area.key === activeKey;
          const Icon = area.icon;
          return (
            <Fragment key={area.key}>
              {i > 0 && area.band !== shown[i - 1].band ? <BandLine /> : null}
              <li>
                {renderItem(area, {
                  className: cn(railItem, active ? railActive : railIdle),
                  content: (
                    <>
                      <span className="relative flex">
                        <Icon className={cn("size-5", active && "text-coral")} strokeWidth={active ? 2 : 1.8} />
                        <AreaCount area={area} />
                      </span>
                      <span className="max-w-full truncate">{area.label}</span>
                    </>
                  ),
                })}
              </li>
            </Fragment>
          );
        })}
      </ul>

      {footer || isFullAdmin ? (
        <>
          <div className="min-h-3 flex-1" />
          <div className="flex w-full flex-col gap-0.5">
            {footer}
            {isFullAdmin ? (
              <Link
                href={SETTINGS_HREF}
                onClick={onNavigate}
                aria-current={onSettings ? "page" : undefined}
                className={cn(railItem, onSettings ? railActive : railIdle)}
              >
                <SettingsIcon className={cn("size-5", onSettings && "text-coral")} />
                <span>Settings</span>
              </Link>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

/** The thin line between two bands of the rail. */
function BandLine() {
  return <li aria-hidden="true" className="mx-auto my-1.5 h-px w-9 shrink-0 bg-white/20" />;
}

type LiveBadge = "approvals" | "team";

/**
 * An area made only of Approvals and My team (Org, for someone who sees
 * neither the staff nor Culture): shown to people it applies to.
 */
function relevanceOf(area: NavArea): LiveBadge[] | null {
  const badges = area.modules.map((mod) => mod.badge);
  return badges.every((badge) => badge === "approvals" || badge === "team")
    ? (badges as LiveBadge[])
    : null;
}

/** Those with something to approve, or with reports of their own. */
function appliesTo(badge: LiveBadge, data: ApprovalsSummary | undefined) {
  return Boolean(badge === "approvals" ? data?.relevant : data?.hasTeam);
}

const railPill = "absolute -right-2.5 -top-1.5 h-4 min-w-4 px-1 text-[10px] ring-2 ring-nav";
const topBarPill = "absolute right-0.5 top-0.5 h-4 min-w-4 px-1 text-[10px] ring-2 ring-white";

/** Unread messages on Messages; what's waiting on Org, which holds Approvals. */
function AreaCount({ area, className = railPill }: { area: NavArea; className?: string }) {
  const badges = area.modules.map((mod) => mod.badge);
  if (badges.includes("messages")) return <UnreadCount className={className} />;
  if (badges.includes("approvals")) return <WaitingCount className={className} />;
  return null;
}

function UnreadCount({ className }: { className: string }) {
  const { data } = useChatUnread();
  return data ? <CountPill count={data} label="unread" className={className} /> : null;
}

function WaitingCount({ className }: { className: string }) {
  const { data } = useApprovalsSummary();
  return data?.relevant && data.count ? (
    <CountPill count={data.count} label="waiting" className={className} />
  ) : null;
}

/**
 * The areas drawn in the top bar instead of the rail (Messages): an icon
 * link each, with its count.
 */
export function TopBarAreas({ nav, className }: { nav: AdminNav; className: string }) {
  const pathname = usePathname() ?? "";
  return nav.sections
    .filter(isArea)
    .filter((area) => area.topBar)
    .map((area) => {
      const href = area.modules[0].href;
      const Icon = area.icon;
      return (
        <Link
          key={area.key}
          href={href}
          aria-label={area.label}
          aria-current={pathname === href || pathname.startsWith(href + "/") ? "page" : undefined}
          className={cn(className, "relative")}
        >
          <Icon className="size-[21px]" />
          <AreaCount area={area} className={topBarPill} />
        </Link>
      );
    });
}

function CountPill({ count, label, className }: { count: number; label: string; className?: string }) {
  return (
    <span
      className={cn(
        "flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1.5 text-[11px] font-semibold tabular-nums text-white",
        className,
      )}
    >
      <span className="sr-only">
        {count} {label}
      </span>
      <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
    </span>
  );
}

/* -------------------------------------------------------------------- panel */

type Block =
  | { kind: "module"; mod: NavModule }
  | { kind: "pages"; key: string; heading?: string; children: NavChild[]; settings: NavLink[] }
  | { kind: "rule"; key: string };

/** A module's pages, and apart from them its settings pages. */
function splitSettings(children: readonly NavChild[]) {
  const pages: NavChild[] = [];
  const settings: NavLink[] = [];
  let inSettings = false;
  for (const child of children) {
    if (child.kind === "divider") {
      inSettings = Boolean(child.groups);
      if (!inSettings) pages.push(child);
    } else if (inSettings) {
      settings.push(child);
    } else {
      pages.push(child);
    }
  }
  // No line left hanging at either end.
  while (pages.length) {
    const first = pages[0];
    if (first.kind !== "divider" || first.label) break;
    pages.shift();
  }
  while (pages.length && pages[pages.length - 1].kind === "divider") pages.pop();
  return { pages, settings };
}

/**
 * What an area's panel lists: each module's pages under its name (no name
 * when it's the only module: the panel's title says it), modules with no
 * pages as single links. Each module's settings stay with it: at the end of
 * its pages, or, for an area's only module, listed after them.
 */
function panelOf(area: NavArea) {
  const blocks: Block[] = [];
  let settings: NavLink[] = [];
  const named = area.modules.length > 1;
  let afterPages = false;
  for (const mod of area.modules) {
    if (!mod.children?.length) {
      // A line, so a lone link doesn't read as one of the pages above it.
      if (afterPages) blocks.push({ kind: "rule", key: `rule-${mod.key}` });
      afterPages = false;
      blocks.push({ kind: "module", mod });
      continue;
    }
    const { pages, settings: links } = splitSettings(mod.children);
    if (named) {
      if (!pages.length && !links.length) continue;
      blocks.push({ kind: "pages", key: mod.key, heading: mod.label, children: pages, settings: links });
    } else {
      if (pages.length) blocks.push({ kind: "pages", key: mod.key, children: pages, settings: [] });
      settings = links;
    }
    afterPages = true;
  }
  return { blocks, settings };
}

const panelRow = cn(
  "flex min-h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[13.5px] no-underline transition-colors",
  focusRing,
);
const panelIdle = "font-medium text-ink-2 hover:bg-tint hover:text-ink";
const panelActive = "bg-primary-soft font-semibold text-primary hover:text-primary";
const panelHeading = "mb-1 mt-4 px-2.5 text-[12px] font-bold uppercase tracking-[0.06em] text-ink";

function AreaPanel({
  area,
  nav,
  onNavigate,
  onHide,
  className,
  headerClassName,
}: {
  area: NavArea;
  nav: AdminNav;
  onNavigate?: () => void;
  onHide?: () => void;
  className?: string;
  headerClassName?: string;
}) {
  const id = useId();
  const { blocks, settings } = useMemo(() => panelOf(area), [area]);
  const { activeHref, activeModuleKey } = nav;

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn("flex min-h-0 w-[228px] shrink-0 flex-col border-r border-line-soft bg-white", className)}
    >
      {/* As tall as the top bar, so the two lines meet. */}
      <div
        className={cn(
          "flex h-14 shrink-0 items-center gap-1 border-b border-line-soft pl-[18px] pr-2",
          headerClassName,
        )}
      >
        <h2
          id={`${id}-title`}
          className="min-w-0 flex-1 truncate font-display text-[17px] font-semibold tracking-[-0.01em] text-ink"
        >
          {area.label}
        </h2>
        {onHide ? (
          <button
            type="button"
            data-nav-hide=""
            onClick={onHide}
            aria-label="Hide menu"
            title="Hide menu"
            className={cn(
              "flex size-8 cursor-pointer items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-tint hover:text-ink",
              focusRing,
            )}
          >
            <SidebarCollapseIcon className="size-[18px]" />
          </button>
        ) : null}
      </div>

      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-2.5 pb-6 pt-2">
        <ul className="flex flex-col gap-px [&>li:first-child>p:first-child]:mt-1">
          {blocks.map((block) => {
            if (block.kind === "rule") {
              return (
                <li key={block.key} aria-hidden="true">
                  <span className="mx-2.5 my-2 block h-px bg-line-soft" />
                </li>
              );
            }
            if (block.kind === "module") {
              return (
                <ModuleRow
                  key={block.mod.key}
                  mod={block.mod}
                  active={activeModuleKey === block.mod.key}
                  onNavigate={onNavigate}
                />
              );
            }
            const headingId = `${id}-${block.key}`;
            return (
              <li key={block.key}>
                {block.heading ? (
                  <p id={headingId} className={panelHeading}>
                    {block.heading}
                  </p>
                ) : null}
                <ul aria-labelledby={block.heading ? headingId : undefined} className="flex flex-col gap-px">
                  {block.children.map((child, i) =>
                    child.kind === "link" ? (
                      <li key={child.href + child.label}>
                        <PanelLink
                          href={child.href}
                          label={child.label}
                          active={activeHref === child.href}
                          onNavigate={onNavigate}
                        />
                      </li>
                    ) : child.label ? (
                      <li key={`heading-${i}`}>
                        <p className={panelHeading}>{child.label}</p>
                      </li>
                    ) : (
                      <li key={`rule-${i}`} aria-hidden="true">
                        <span className="mx-2.5 my-2 block h-px bg-line-soft" />
                      </li>
                    ),
                  )}
                  {block.settings.length ? (
                    <ModuleSettingsRow
                      name={block.heading ?? area.label}
                      links={block.settings}
                      activeHref={activeHref}
                      onNavigate={onNavigate}
                    />
                  ) : null}
                </ul>
              </li>
            );
          })}
        </ul>

        {settings.length ? (
          <SettingsList
            settings={settings}
            headingId={`${id}-settings`}
            activeHref={activeHref}
            onNavigate={onNavigate}
          />
        ) : null}
      </div>
    </section>
  );
}

/** The settings of an area's only module, listed as they are. */
function SettingsList({
  settings,
  headingId,
  activeHref,
  onNavigate,
}: {
  settings: NavLink[];
  headingId: string;
  activeHref: string | null;
  onNavigate?: () => void;
}) {
  return (
    <>
      <p id={headingId} className={panelHeading}>
        Settings
      </p>
      <ul aria-labelledby={headingId} className="flex flex-col gap-px">
        {settings.map((link) => (
          <li key={link.href + link.label}>
            <PanelLink href={link.href} label={link.label} active={activeHref === link.href} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * One module's settings, at the end of its pages in an area of several: a
 * Settings row, whose pages show under it while you're on one of them.
 */
function ModuleSettingsRow({
  name,
  links,
  activeHref,
  onNavigate,
}: {
  name: string;
  links: NavLink[];
  activeHref: string | null;
  onNavigate?: () => void;
}) {
  const open = links.some((link) => link.href === activeHref);
  const Chevron = open ? ChevronDownIcon : ChevronRightIcon;
  return (
    <li>
      <PanelLink
        href={links[0].href}
        label="Settings"
        active={false}
        onNavigate={onNavigate}
        className={open ? "font-semibold text-ink" : undefined}
        trailing={<Chevron className="size-4 text-ink-3" strokeWidth={2} />}
      />
      {open ? (
        <ul aria-label={`${name} settings`} className="mb-1 ml-3.5 mt-px flex flex-col gap-px border-l border-line-soft pl-2">
          {links.map((link) => (
            <li key={link.href + link.label}>
              <PanelLink
                href={link.href}
                label={link.label}
                active={activeHref === link.href}
                onNavigate={onNavigate}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function PanelLink({
  href,
  label,
  active,
  onNavigate,
  trailing,
  className,
}: {
  href: string;
  label: string;
  active: boolean;
  onNavigate?: () => void;
  trailing?: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(panelRow, active ? panelActive : panelIdle, className)}
    >
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {trailing}
    </Link>
  );
}

type ModuleRowProps = { mod: NavModule; active: boolean; onNavigate?: () => void };

/** A module with no pages under it (Approvals, Reimbursements, Documents): one link. */
function ModuleRow(props: ModuleRowProps) {
  if (props.mod.badge === "approvals" || props.mod.badge === "team") {
    return <LiveModuleRow {...props} badge={props.mod.badge} />;
  }
  return (
    <li>
      <PanelLink href={props.mod.href} label={props.mod.label} active={props.active} onNavigate={props.onNavigate} />
    </li>
  );
}

/** Approvals, with what's waiting, or My team: only for people it applies to. */
function LiveModuleRow({ mod, active, onNavigate, badge }: ModuleRowProps & { badge: LiveBadge }) {
  const { data } = useApprovalsSummary();
  if (!appliesTo(badge, data)) return null;
  const count = badge === "approvals" ? (data?.count ?? 0) : 0;
  return (
    <li>
      <PanelLink
        href={mod.href}
        label={mod.label}
        active={active}
        onNavigate={onNavigate}
        trailing={count ? <CountPill count={count} label="waiting" /> : null}
      />
    </li>
  );
}
