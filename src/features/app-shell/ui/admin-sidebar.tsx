"use client";

import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { CENTA_LOGO_SRC } from "@/shared/constants/brand";
import { BrandRing } from "@/shared/ui/brand-ring";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";
import { SidebarCollapseIcon, SidebarExpandIcon } from "@/shared/ui/icons";

import type { AdminNav } from "../model/use-admin-nav";
import { SidebarNav } from "./sidebar-nav";

/** Deep-teal desktop sidebar (≥1024px). 264px, or a 76px icon rail. */
export function AdminSidebar({
  nav,
  collapsed,
  onToggleCollapsed,
  homeHref = "/dashboard",
}: {
  nav: AdminNav;
  homeHref?: string;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}) {
  return (
    <aside
      aria-label="Main navigation"
      className={cn(
        "no-scrollbar sticky top-0 hidden h-dvh shrink-0 flex-col gap-5 overflow-y-auto overflow-x-hidden bg-nav pb-4 pt-5 transition-[width] duration-200 lg:flex",
        collapsed ? "w-[76px] px-4" : "w-[264px] px-3.5",
      )}
    >
      <Link
        href={homeHref}
        className={cn(
          "flex shrink-0 items-center rounded-lg",
          focusRingOnPanel,
          collapsed ? "justify-center py-1" : "px-2.5 py-1",
        )}
      >
        {collapsed ? (
          <BrandRing static label="Centa home" className="size-[34px]" />
        ) : (
          <Image
            src={CENTA_LOGO_SRC}
            alt="Centa home"
            width={87}
            height={30}
            priority
            className="h-[30px] w-auto"
          />
        )}
      </Link>

      <div className="flex-1">
        <SidebarNav nav={nav} collapsed={collapsed} />
      </div>

      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-label={collapsed ? "Expand menu" : undefined}
        className={cn(
          "flex min-h-[42px] shrink-0 cursor-pointer items-center gap-3 rounded-[10px] text-sm font-medium text-panel-ink transition-colors hover:bg-white/[0.06] hover:text-white",
          focusRingOnPanel,
          collapsed ? "mx-auto size-11 justify-center" : "px-3",
        )}
      >
        {collapsed ? <SidebarExpandIcon /> : <SidebarCollapseIcon />}
        {collapsed ? null : "Collapse menu"}
      </button>
    </aside>
  );
}
