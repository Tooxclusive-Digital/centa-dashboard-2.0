"use client";

import { ClientGuard } from "@/lib/guard/ClientGuard";
import { PageContainer } from "@/shared/ui/page-container";

/** HR's side of culture: the same keys the API checks. */
export default function CultureLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageContainer>
      <ClientGuard need={["dashboard.login", "announcements.manage", "company.manage"]} onMissing="/dashboard">
        {children}
      </ClientGuard>
    </PageContainer>
  );
}
