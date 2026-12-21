"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { CENTA_LOGO_SRC } from "@/shared/constants/brand";
import { focusRing } from "@/shared/ui/focus-ring";
import { MegaphoneIcon, SearchIcon, SettingsIcon } from "@/shared/ui/icons";

import type { AdminNav } from "../model/use-admin-nav";
import { AccountMenu, type AccountLink } from "./account-menu";
import { MobileNav } from "./mobile-nav";
import { NotificationsPopover } from "./notifications-popover";
import { TopBarAreas } from "./rail-nav";

const iconButton = cn(
  "flex size-10 shrink-0 items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-tint-strong hover:text-ink",
  focusRing,
);

export function AdminTopBar({
  nav,
  isFullAdmin,
  onOpenSearch,
  homeHref = "/dashboard",
  announcementHref = "/dashboard/announcement",
  showMobileMenu = true,
  accountLinks,
}: {
  nav: AdminNav;
  isFullAdmin: boolean;
  onOpenSearch: () => void;
  homeHref?: string;
  /** Null hides the feed shortcut. */
  announcementHref?: string | null;
  /** The employee portal uses a bottom tab bar instead of the drawer. */
  showMobileMenu?: boolean;
  accountLinks?: AccountLink[];
}) {
  const pathname = usePathname() ?? "";

  return (
    <header className="sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b border-line-soft bg-white/90 px-3 backdrop-blur-md sm:gap-3 sm:px-5 lg:px-6">
      {showMobileMenu ? <MobileNav nav={nav} homeHref={homeHref} isFullAdmin={isFullAdmin} /> : null}
      <Link
        href={homeHref}
        className={cn("shrink-0 rounded-lg lg:hidden", focusRing)}
      >
        <Image
          src={CENTA_LOGO_SRC}
          alt="Centa home"
          width={75}
          height={26}
          className="h-[26px] w-auto"
        />
      </Link>

      {/* Search: full field from 640px, icon button below. */}
      <button
        type="button"
        onClick={onOpenSearch}
        aria-label="Search Centa"
        aria-keyshortcuts="Meta+K Control+K"
        className={cn(
          "hidden h-10 max-w-[460px] flex-1 cursor-text items-center gap-2.5 rounded-xl border-[1.5px] border-border bg-white pl-3.5 pr-3 text-left text-[14.5px] text-ink-3 transition-colors hover:border-line-strong sm:flex",
          focusRing,
        )}
      >
        <SearchIcon className="size-[18px]" strokeWidth={2} />
        <span className="flex-1 truncate">Search pages and settings…</span>
        <kbd className="hidden rounded-md border border-border bg-fill px-1.5 py-0.5 font-sans text-xs font-semibold text-ink-2 md:inline">
          ⌘K
        </kbd>
      </button>

      <div className="flex-1" />

      <button
        type="button"
        onClick={onOpenSearch}
        aria-label="Search Centa"
        className={cn(iconButton, "sm:hidden")}
      >
        <SearchIcon className="size-[21px]" strokeWidth={1.9} />
      </button>

      <div className="flex items-center gap-1">
        {/* The dashboard's Messages, with its unread count; Culture has the feed. */}
        {nav.rail ? <TopBarAreas nav={nav} className={iconButton} /> : null}
        {announcementHref && !nav.rail ? (
          <Link
            href={announcementHref}
            aria-label="Feed"
            aria-current={pathname.startsWith(announcementHref) ? "page" : undefined}
            className={cn(iconButton, "hidden sm:flex")}
          >
            <MegaphoneIcon className="size-[21px]" />
          </Link>
        ) : null}
        <NotificationsPopover />
        {isFullAdmin ? (
          <Link
            href="/dashboard/settings"
            aria-label="Settings"
            aria-current={pathname.startsWith("/dashboard/settings") ? "page" : undefined}
            // On the desktop, Settings is in the rail, after Reports.
            className={cn(iconButton, "hidden sm:flex", nav.rail && "lg:hidden")}
          >
            <SettingsIcon className="size-[21px]" />
          </Link>
        ) : null}
      </div>

      <span aria-hidden="true" className="hidden h-7 w-px bg-border sm:block" />

      <AccountMenu showAccountLinks={isFullAdmin} links={accountLinks} />
    </header>
  );
}
