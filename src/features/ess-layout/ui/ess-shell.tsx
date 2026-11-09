"use client";

import * as React from "react";

import { AppFrame } from "@/features/app-shell/ui/app-frame";
import { PageContainer } from "@/shared/ui/page-container";

import { useEssNav } from "../model/use-ess-nav";
import { EssTabBar } from "./ess-tab-bar";

/** Same frame as the dashboard, with a tab bar instead of the mobile drawer. */
export function EssShell({ children }: { children: React.ReactNode }) {
  const nav = useEssNav();
  const canSeeProfile = nav.links.some(({ link }) => link.href === "/ess/profile");

  return (
    <AppFrame
      nav={nav}
      isFullAdmin={false}
      homeHref="/ess"
      announcementHref={null}
      showMobileMenu={false}
      accountLinks={canSeeProfile ? [{ label: "Profile", href: "/ess/profile" }] : []}
      bottomBar={<EssTabBar nav={nav} />}
    >
      <PageContainer className="pb-[calc(env(safe-area-inset-bottom)+104px)] [--form-actions-bottom:calc(env(safe-area-inset-bottom)+64px)] lg:pb-12 lg:[--form-actions-bottom:0px]">
        {children}
      </PageContainer>
    </AppFrame>
  );
}
