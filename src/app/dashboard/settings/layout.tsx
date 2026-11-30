"use client";

import { usePathname } from "next/navigation";

import BackButton from "@/shared/ui/back-button";
import { PageContainer } from "@/shared/ui/page-container";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // Pages inside an integration go back to Integrations, not all settings.
  const inIntegration = pathname.startsWith("/dashboard/settings/integrations/");
  return (
    <PageContainer>
      {pathname === "/dashboard/settings" ? null : inIntegration ? (
        <BackButton href="/dashboard/settings/integrations" label="Back to integrations" className="mb-0" />
      ) : (
        <BackButton href="/dashboard/settings" label="Back to settings" className="mb-0" />
      )}
      {children}
    </PageContainer>
  );
}
