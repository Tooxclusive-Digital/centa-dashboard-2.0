"use client";

import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

import { FULL_ADMIN_ROLES } from "../config/admin-nav";
import { useAdminNav } from "../model/use-admin-nav";
import { AppFrame } from "./app-frame";

/**
 * Redesigned pages draw their own full-width canvas (PageContainer).
 * Everything else still gets the legacy padding until its module is migrated.
 */
const FULL_BLEED_EXACT = new Set(["/dashboard"]);
const FULL_BLEED_PREFIXES = [
  "/dashboard/employees",
  "/dashboard/company",
  "/dashboard/performance",
  "/dashboard/attendance",
  "/dashboard/payroll",
  "/dashboard/leave",
  "/dashboard/announcement",
  "/dashboard/expenses",
  "/dashboard/benefits",
  "/dashboard/assets",
  "/dashboard/documents",
  "/dashboard/recruitment",
  "/dashboard/settings",
  "/dashboard/approvals",
  "/dashboard/team",
];

function isFullBleed(pathname: string) {
  return (
    FULL_BLEED_EXACT.has(pathname) ||
    FULL_BLEED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))
  );
}

function isFullAdminRole(role: unknown) {
  const roles = Array.isArray(role) ? role : [role];
  return roles.some(
    (r) =>
      typeof r === "string" &&
      (FULL_ADMIN_ROLES as readonly string[]).includes(r.toLowerCase()),
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const nav = useAdminNav();
  const pathname = usePathname() ?? "";
  const { data: session } = useSession();

  return (
    <AppFrame
      nav={nav}
      isFullAdmin={isFullAdminRole(session?.user?.role)}
      mainClassName={isFullBleed(pathname) ? undefined : "px-2 pb-10 pt-6 sm:px-4 lg:px-6"}
    >
      {children}
    </AppFrame>
  );
}
