"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";
import { ChevronDownIcon } from "@/shared/ui/icons";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { useApprovalsSummary } from "@/features/approvals/hooks/use-approvals";

import type { NavModule } from "../config/admin-nav";
import type { AdminNav } from "../model/use-admin-nav";

const rowBase = cn(
  "flex min-h-[42px] w-full items-center gap-3 rounded-[10px] px-3 text-left text-[14.5px] no-underline transition-colors",
  focusRingOnPanel,
);
const rowIdle = "font-medium text-[#C9DCDC] hover:bg-white/[0.06] hover:text-white";
const rowActive = "bg-white/10 font-semibold text-white hover:text-white";

/**
 * Module list for the deep-teal sidebar. Used by the desktop sidebar
 * (expanded or collapsed to an icon rail) and the mobile drawer.
 */
export function SidebarNav({
  nav,
  collapsed = false,
  onNavigate,
}: {
  nav: AdminNav;
  collapsed?: boolean;
  /** Called after a link is followed (closes the mobile drawer). */
  onNavigate?: () => void;
}) {
  const { sections, activeModuleKey, activeHref } = nav;
  const [openKey, setOpenKey] = useState<string | null>(activeModuleKey);

  // Follow the route: opening a page in another module opens that group.
  useEffect(() => {
    setOpenKey(activeModuleKey);
  }, [activeModuleKey]);

  return (
    <nav aria-label="Main" className="flex flex-col">
      {sections.map((section, i) => (
        <div key={section.label ?? `section-${i}`}>
          {section.label ? (
            collapsed ? (
              <hr className="mx-auto my-3 w-8 border-white/10" />
            ) : (
              <p className="mb-1.5 mt-3.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8DB0B1]">
                {section.label}
              </p>
            )
          ) : null}

          <ul className="flex flex-col gap-0.5">
            {section.modules.map((mod) => {
              const item = {
                mod,
                collapsed,
                active: activeModuleKey === mod.key,
                activeHref,
                open: openKey === mod.key,
                onToggle: () =>
                  setOpenKey((k) => (k === mod.key ? null : mod.key)),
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
  activeHref: string | null;
  open: boolean;
  onToggle: () => void;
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
  activeHref,
  open,
  onToggle,
  onNavigate,
  count = 0,
}: ModuleItemProps) {
  const listId = useId();
  const Icon = mod.icon;
  const icon = (
    <Icon className={cn(active ? "text-coral" : "text-[#9FC0C1]")} />
  );

  // Icon rail: every module is a link to its landing page, named by a tooltip.
  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            href={mod.href}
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

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={listId}
        className={cn(rowBase, "cursor-pointer", active ? rowActive : rowIdle)}
      >
        {icon}
        <span className="flex-1">{mod.label}</span>
        <ChevronDownIcon
          className={cn(
            "size-4 opacity-70 transition-transform duration-150",
            open && "rotate-180",
          )}
          strokeWidth={2}
        />
      </button>

      {open ? (
        <ul
          id={listId}
          className="mb-1.5 ml-[22px] mt-0.5 flex flex-col gap-px border-l border-white/12 pl-3"
        >
          {mod.children.map((child, i) =>
            child.kind === "divider" ? (
              <li key={`divider-${i}`} aria-hidden="true">
                <span className="mx-2 my-1.5 block h-px bg-white/10" />
              </li>
            ) : (
              <li key={child.href + child.label}>
                <Link
                  href={child.href}
                  aria-current={activeHref === child.href ? "page" : undefined}
                  onClick={onNavigate}
                  className={cn(
                    "flex min-h-[34px] items-center gap-2 rounded-lg px-2.5 text-[13.5px] no-underline transition-colors",
                    focusRingOnPanel,
                    activeHref === child.href
                      ? "bg-white/10 font-semibold text-white hover:text-white"
                      : "font-medium text-[#A9C3C4] hover:bg-white/5 hover:text-white",
                  )}
                >
                  {activeHref === child.href ? (
                    <span
                      aria-hidden="true"
                      className="size-1.5 shrink-0 rounded-full bg-coral"
                    />
                  ) : null}
                  {child.label}
                </Link>
              </li>
            ),
          )}
        </ul>
      ) : null}
    </>
  );
}
