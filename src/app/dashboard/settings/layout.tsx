"use client";

import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

import { ROLES_SETTING, isFullAdminRole } from "@/features/app-shell/config/settings-nav";
import BackButton from "@/shared/ui/back-button";
import { PageContainer } from "@/shared/ui/page-container";

/** Billing's own pages go back a step, not to all settings. */
const BILLING = "/dashboard/settings/billing";
function billingBack(pathname: string) {
  if (!pathname.startsWith(`${BILLING}/`)) return null;
  return pathname === `${BILLING}/checkout` || pathname === `${BILLING}/move-down`
    ? { href: `${BILLING}/plans`, label: "Back to plans" }
    : { href: BILLING, label: "Back to billing" };
}

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  // Pages inside an integration go back to Integrations, not all settings.
  const inIntegration = pathname.startsWith("/dashboard/settings/integrations/");
  // Roles & permissions has a breadcrumb back to Settings instead.
  const hasCrumbs = (ROLES_SETTING.tabs ?? []).some((tab) => tab.href === pathname);
  // Settings itself is for admins and HR; a manager on their profile or on
  // Billing has nowhere to go back to.
  const canOpenSettings = isFullAdminRole(session?.user?.role);
  const billing = billingBack(pathname);
  return (
    <PageContainer>
      {pathname === "/dashboard/settings" || hasCrumbs ? null : inIntegration ? (
        <BackButton href="/dashboard/settings/integrations" label="Back to integrations" className="mb-0" />
      ) : billing ? (
        <BackButton href={billing.href} label={billing.label} className="mb-0" />
      ) : canOpenSettings ? (
        <BackButton href="/dashboard/settings" label="Back to settings" className="mb-0" />
      ) : null}
      {children}
    </PageContainer>
  );
}
