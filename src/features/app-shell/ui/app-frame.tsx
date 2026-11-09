"use client";

import * as React from "react";
import { useCallback, useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { TooltipProvider } from "@/shared/ui/tooltip";

import type { AdminNav } from "../model/use-admin-nav";
import type { AccountLink } from "./account-menu";
import { AdminSidebar } from "./admin-sidebar";
import { AdminTopBar } from "./admin-top-bar";
import { CommandMenu } from "./command-menu";
import ScrollToTop from "./scroll-to-top";

const COLLAPSE_KEY = "centa:sidebar-collapsed";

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
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Restore the sidebar preference after mount (avoids a hydration mismatch).
  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      /* storage unavailable */
    }
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, []);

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

        <AdminSidebar
          nav={nav}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          homeHref={homeHref}
        />

        <div className="flex min-w-0 flex-1 flex-col">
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
      </div>
    </TooltipProvider>
  );
}
