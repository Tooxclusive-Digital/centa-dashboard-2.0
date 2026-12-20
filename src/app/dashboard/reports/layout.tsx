"use client";

import { usePathname } from "next/navigation";

import { REPORTS_HOME, reportAt } from "@/features/reports/config/catalog";
import { ClientGuard } from "@/lib/guard/ClientGuard";
import BackButton from "@/shared/ui/back-button";
import { PageContainer } from "@/shared/ui/page-container";

/**
 * Every report sits under Reports. Each page needs the permission its API
 * checks (from the catalogue); without it you land back on the Reports page.
 */
export default function ReportsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const report = reportAt(pathname);

  if (!report) {
    return (
      <PageContainer>
        <ClientGuard need={["dashboard.login"]} onMissing="/ess">
          {children}
        </ClientGuard>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <BackButton href={REPORTS_HOME} label="Back to reports" className="mb-0" />
      <ClientGuard need={["dashboard.login", ...report.permissions]} onMissing={REPORTS_HOME}>
        {children}
      </ClientGuard>
    </PageContainer>
  );
}
