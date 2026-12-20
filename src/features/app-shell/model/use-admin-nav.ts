"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

import { hasPermission } from "@/shared/utils/has-permission";

import {
  type ChecklistKey,
  type NavChild,
  type NavLink,
  type NavModule,
  type NavSection,
} from "../config/admin-nav";
import { DASHBOARD_USER_NAV } from "../config/app-nav";

/** Workspace home pages only match themselves; other links also match sub-routes. */
export function matchesPath(pathname: string, href: string) {
  if (href === "/dashboard" || href === "/ess") return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

/**
 * Drop leading/trailing/consecutive dividers left behind by filtering. Of
 * two in a row, the later one heads the links that follow, so it stays.
 */
function tidyDividers(children: NavChild[]): NavChild[] {
  const out: NavChild[] = [];
  for (const child of children) {
    if (child.kind === "divider") {
      if (out.length === 0) continue;
      if (out[out.length - 1].kind === "divider") {
        out[out.length - 1] = child;
        continue;
      }
    }
    out.push(child);
  }
  while (out.length && out[out.length - 1].kind === "divider") out.pop();
  return out;
}

export type AdminNav = {
  /** The dashboard's areas, drawn as the icon rail; false for the portal's plain list. */
  rail: boolean;
  sections: NavSection[];
  /** Flat list of every visible link, for the command menu. */
  links: { module: NavModule; link: NavLink }[];
  activeModuleKey: string | null;
  activeHref: string | null;
};

/** Filters a nav config by permission and works out the active link. */
export function buildNav(
  config: readonly NavSection[],
  permissions: string[],
  checklist: Partial<Record<ChecklistKey, boolean>>,
  pathname: string,
): AdminNav {
  const sections: NavSection[] = [];

  for (const section of config) {
    const modules: NavModule[] = [];

    for (const mod of section.modules) {
      if (!hasPermission(permissions, mod.permissions)) continue;
      if (mod.anyPermissions && !mod.anyPermissions.some((key) => permissions.includes(key))) continue;

      if (!mod.children) {
        modules.push(mod);
        continue;
      }

      const visible = mod.children.filter((child) => {
        if (child.kind === "divider") return true;
        if (!hasPermission(permissions, child.permissions)) return false;
        if (child.isChecklist && mod.checklistKey) {
          const done = checklist[mod.checklistKey] === true;
          // Keep it while you're on it, so it doesn't vanish mid-visit.
          return !done || matchesPath(pathname, child.href);
        }
        return true;
      });

      const children = tidyDividers(visible);
      if (children.length === 0) continue;
      modules.push({ ...mod, children });
    }

    if (modules.length) sections.push({ ...section, modules });
  }

  // Flatten for active-route matching and search.
  const links: AdminNav["links"] = [];
  for (const section of sections) {
    for (const mod of section.modules) {
      if (!mod.children) {
        links.push({
          module: mod,
          link: { kind: "link", label: mod.label, href: mod.href, permissions: mod.permissions },
        });
        continue;
      }
      for (const child of mod.children) {
        if (child.kind === "link") links.push({ module: mod, link: child });
      }
    }
  }

  // Most specific (longest) matching link wins.
  const best = links
    .filter(({ link }) => matchesPath(pathname, link.href))
    .sort((a, b) => b.link.href.length - a.link.href.length)[0];

  return {
    // From the menu itself, not what's left after filtering, so it doesn't flip while the session loads.
    rail: config.length > 0 && config.every((section) => Boolean(section.key && section.icon)),
    sections,
    links,
    activeModuleKey: best?.module.key ?? null,
    activeHref: best?.link.href ?? null,
  };
}

export function useAdminNav(): AdminNav {
  const { data: session } = useSession();
  const pathname = usePathname() ?? "";

  const permissions = useMemo(
    () => (session?.permissions ?? []) as string[],
    [session?.permissions],
  );
  const checklist = useMemo(
    () => (session?.checklist ?? {}) as Partial<Record<ChecklistKey, boolean>>,
    [session?.checklist],
  );

  return useMemo(
    () => buildNav(DASHBOARD_USER_NAV, permissions, checklist, pathname),
    [permissions, checklist, pathname],
  );
}
