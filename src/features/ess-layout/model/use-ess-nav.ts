"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

import { buildNav, type AdminNav } from "@/features/app-shell/model/use-admin-nav";

import { ESS_NAV } from "../config/ess-nav";

export function useEssNav(): AdminNav {
  const { data: session } = useSession();
  const pathname = usePathname() ?? "";

  const permissions = useMemo(
    () => (session?.permissions ?? []) as string[],
    [session?.permissions],
  );

  return useMemo(() => buildNav(ESS_NAV, permissions, {}, pathname), [permissions, pathname]);
}
