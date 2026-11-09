"use client";

import { usePathname } from "next/navigation";

import BackButton from "@/shared/ui/back-button";
import { PageContainer } from "@/shared/ui/page-container";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <PageContainer>
      {pathname === "/dashboard/settings" ? null : (
        <BackButton href="/dashboard/settings" label="Back to settings" className="mb-0" />
      )}
      {children}
    </PageContainer>
  );
}
