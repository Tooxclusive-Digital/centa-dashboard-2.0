"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import { canUseDashboard, isFullAdminRole } from "@/features/app-shell/config/app-nav";
import { useAdminNav } from "@/features/app-shell/model/use-admin-nav";
import { AppFrame } from "@/features/app-shell/ui/app-frame";
import { PageContainer } from "@/shared/ui/page-container";

import { useEssNav } from "../model/use-ess-nav";
import { EssTabBar } from "./ess-tab-bar";

/**
 * The portal's pages. Someone who also uses the dashboard sees them in the
 * dashboard's frame and sidebar, under My HR, so there's nothing to switch.
 * Everyone else gets the portal menu, with a tab bar instead of the drawer.
 */
export function EssShell({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const essNav = useEssNav();
  const dashboardNav = useAdminNav();
  const dashboardUser = canUseDashboard(session?.user?.role);

  // There's one home: the dashboard's, with your own day at the top.
  React.useEffect(() => {
    if (dashboardUser && pathname === "/ess") router.replace("/dashboard");
  }, [dashboardUser, pathname, router]);

  if (dashboardUser) {
    return (
      <AppFrame nav={dashboardNav} isFullAdmin={isFullAdminRole(session?.user?.role)}>
        <PageContainer className="pb-12 [--form-actions-bottom:0px]">{children}</PageContainer>
      </AppFrame>
    );
  }

  const canSeeProfile = essNav.links.some(({ link }) => link.href === "/ess/profile");
  return (
    <AppFrame
      nav={essNav}
      isFullAdmin={false}
      homeHref="/ess"
      announcementHref="/ess/announcement"
      showMobileMenu={false}
      accountLinks={canSeeProfile ? [{ label: "Profile", href: "/ess/profile" }] : []}
      bottomBar={<EssTabBar nav={essNav} />}
    >
      <PageContainer className="pb-[calc(env(safe-area-inset-bottom)+104px)] [--form-actions-bottom:calc(env(safe-area-inset-bottom)+64px)] lg:pb-12 lg:[--form-actions-bottom:0px]">
        {children}
      </PageContainer>
    </AppFrame>
  );
}
