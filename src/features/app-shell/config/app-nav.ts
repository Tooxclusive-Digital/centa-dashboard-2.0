import { ESS_NAV } from "@/features/ess-layout/config/ess-nav";
import { UserIcon } from "@/shared/ui/icons";

import {
  ADMIN_NAV,
  FULL_ADMIN_ROLES,
  type NavArea,
  type NavChild,
  type NavModule,
  type NavSection,
} from "./admin-nav";

/**
 * One sidebar for everyone, as in the app: no switching between "My HR" and
 * "Work". People who only use the employee portal get the portal menu. People
 * who also use the dashboard get the dashboard's rail, with their own pages
 * in its My HR area.
 */

/** Roles that can open the dashboard (/dashboard); everyone else uses /ess. */
export const DASHBOARD_ROLES = [...FULL_ADMIN_ROLES, "manager"] as const;

export function canUseDashboard(role: unknown): boolean {
  const roles = Array.isArray(role) ? role : [role];
  return roles.some(
    (r) =>
      typeof r === "string" &&
      (DASHBOARD_ROLES as readonly string[]).includes(r.trim().toLowerCase()),
  );
}

/** Admins, super admins and HR managers: they see settings and account pages. */
export function isFullAdminRole(role: unknown): boolean {
  const roles = Array.isArray(role) ? role : [role];
  return roles.some(
    (r) =>
      typeof r === "string" &&
      (FULL_ADMIN_ROLES as readonly string[]).includes(r.trim().toLowerCase()),
  );
}

const [ESS_TOP, ...PERSONAL_SECTIONS] = ESS_NAV;

/** A portal section's modules as links under its heading, keeping each module's permissions. */
function asChildren(sections: readonly NavSection[]): NavChild[] {
  const out: NavChild[] = [];
  for (const section of sections) {
    out.push({ kind: "divider", label: section.label });
    for (const mod of section.modules) {
      if (!mod.children) {
        out.push({
          kind: "link",
          label: mod.label,
          href: mod.href,
          permissions: mod.permissions,
          icon: mod.icon,
        });
        continue;
      }
      for (const child of mod.children) {
        out.push(
          child.kind === "link"
            ? { ...child, permissions: [...new Set([...mod.permissions, ...child.permissions])] }
            : child,
        );
      }
    }
  }
  return out;
}

const profile = ESS_TOP.modules.find((mod) => mod.key === "profile");

/**
 * Your own HR, as one menu: the portal's pages, at their portal addresses.
 * Your day (clock, leave, what's waiting) is on the dashboard home.
 */
const MY_HR: NavModule = {
  key: "myhr",
  label: "My HR",
  href: profile?.href ?? "/ess/profile",
  icon: UserIcon,
  permissions: ["ess.login"],
  children: [
    ...(profile
      ? [{ kind: "link" as const, label: "Profile and payslips", href: profile.href, permissions: profile.permissions }]
      : []),
    ...asChildren(PERSONAL_SECTIONS),
  ],
};

const MY_HR_AREA: NavArea = { key: "myhr", label: "My HR", icon: UserIcon, band: "you", modules: [MY_HR] };
const afterApprovals = ADMIN_NAV.findIndex((area) => area.key === "approvals") + 1;

/** Home, Messages and Approvals, then your own HR, then the company's areas. */
export const DASHBOARD_USER_NAV: readonly NavArea[] = [
  ...ADMIN_NAV.slice(0, afterApprovals),
  MY_HR_AREA,
  ...ADMIN_NAV.slice(afterApprovals),
];

/** People without the dashboard keep the portal menu as it is. */
export const PORTAL_USER_NAV: readonly NavSection[] = ESS_NAV;
