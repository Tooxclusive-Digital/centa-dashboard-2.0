"use client";

import * as React from "react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { ChatRealtime } from "@/features/chat/realtime";
import { SupportNotices } from "@/features/support-access/ui/support-notices";
import { TooltipProvider } from "@/shared/ui/tooltip";

import type { AdminNav } from "../model/use-admin-nav";
import type { AccountLink } from "./account-menu";
import { AdminSidebar } from "./admin-sidebar";
import { AdminTopBar } from "./admin-top-bar";
import { CommandMenu } from "./command-menu";
import ScrollToTop from "./scroll-to-top";

/** Sidebar, top bar and search, shared by the dashboard and the employee portal. */
export function AppFrame({
  nav,
  isFullAdmin,
  homeHref,
  announcementHref,
  showMobileMenu,
  accountLinks,
  mainClassName,
  bottomBar,
  children,
}: {
  nav: AdminNav;
  isFullAdmin: boolean;
  homeHref?: string;
  announcementHref?: string | null;
  showMobileMenu?: boolean;
  accountLinks?: AccountLink[];
  mainClassName?: string;
  /** Rendered after the page, e.g. a mobile tab bar. */
  bottomBar?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [searchOpen, setSearchOpen] = useState(false);

  // ⌘K / Ctrl+K opens search from anywhere.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex min-h-dvh bg-white text-ink">
        <a
          href="#main-content"
          className="sr-only z-50 rounded-lg bg-white px-4 py-2 font-semibold text-primary shadow focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>

        <AdminSidebar nav={nav} homeHref={homeHref} isFullAdmin={isFullAdmin} />

        <div className="flex min-w-0 flex-1 flex-col">
          <SupportNotices />
          <AdminTopBar
            nav={nav}
            isFullAdmin={isFullAdmin}
            onOpenSearch={() => setSearchOpen(true)}
            homeHref={homeHref}
            announcementHref={announcementHref}
            showMobileMenu={showMobileMenu}
            accountLinks={accountLinks}
          />
          <main id="main-content" className={cn("flex min-w-0 flex-1 flex-col", mainClassName)}>
            {children}
          </main>
        </div>

        {bottomBar}

        <CommandMenu
          open={searchOpen}
          onOpenChange={setSearchOpen}
          nav={nav}
          showAccountLinks={isFullAdmin}
          announcementHref={announcementHref}
        />
        <ScrollToTop />
        <ChatRealtime />
      </div>
    </TooltipProvider>
  );
}
