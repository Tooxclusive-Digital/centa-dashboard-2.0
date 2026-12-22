"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { CentaLogo } from "@/shared/ui/centa-logo";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";

import type { AdminNav } from "../model/use-admin-nav";
import { RailSidebar } from "./rail-nav";
import { SidebarNav } from "./sidebar-nav";

/**
 * Desktop sidebar (≥1024px). The dashboard's is the icon rail with a panel
 * of pages; the employee portal's is a 242px deep-teal list.
 */
export function AdminSidebar({
  nav,
  homeHref = "/dashboard",
  isFullAdmin = false,
}: {
  nav: AdminNav;
  homeHref?: string;
  isFullAdmin?: boolean;
}) {
  if (nav.rail) return <RailSidebar nav={nav} homeHref={homeHref} isFullAdmin={isFullAdmin} />;

  return (
    <aside
      aria-label="Main navigation"
      className="no-scrollbar sticky top-0 hidden h-dvh w-[242px] shrink-0 flex-col gap-2.5 overflow-y-auto overflow-x-hidden bg-nav px-3 pb-4 pt-2 lg:flex"
    >
      <Link
        href={homeHref}
        className={cn("flex shrink-0 items-center rounded-lg px-2.5 py-1", focusRingOnPanel)}
      >
        <CentaLogo label="CentaHR home" className="my-1 h-[18px] w-auto text-white" />
      </Link>

      <div className="flex-1">
        <SidebarNav nav={nav} />
      </div>
    </aside>
  );
}
