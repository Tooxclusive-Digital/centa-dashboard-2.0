"use client";

import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { CENTA_LOGO_SRC } from "@/shared/constants/brand";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";

import type { AdminNav } from "../model/use-admin-nav";
import { SidebarNav } from "./sidebar-nav";
import { SidebarPlanCard } from "./sidebar-plan-card";

/** Deep-teal desktop sidebar (≥1024px), 264px wide. */
export function AdminSidebar({
  nav,
  homeHref = "/dashboard",
}: {
  nav: AdminNav;
  homeHref?: string;
}) {
  return (
    <aside
      aria-label="Main navigation"
      className="no-scrollbar sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col gap-3 overflow-y-auto overflow-x-hidden bg-nav px-3.5 pb-4 pt-2 lg:flex"
    >
      <Link
        href={homeHref}
        className={cn("flex shrink-0 items-center rounded-lg px-2.5 py-1", focusRingOnPanel)}
      >
        <Image
          src={CENTA_LOGO_SRC}
          alt="Centa home"
          width={87}
          height={30}
          priority
          className="h-[30px] w-auto"
        />
      </Link>

      <div className="flex-1">
        <SidebarNav nav={nav} />
      </div>

      <SidebarPlanCard />
    </aside>
  );
}
