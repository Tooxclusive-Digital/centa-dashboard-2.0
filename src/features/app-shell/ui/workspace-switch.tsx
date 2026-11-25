"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import { useWorkspace } from "@/shared/context/workspace";
import { focusRing } from "@/shared/ui/focus-ring";
import Loading from "@/shared/ui/loading";

type Workspace = "manager" | "employee";

/** /dashboard/... ↔ /ess — same mapping as the previous switcher. */
function mapTwinPath(path: string, to: Workspace) {
  if (to === "manager")
    return path.replace(/^\/ess.*$/i, "/dashboard") || "/dashboard";
  return path.replace(/^\/dashboard.*$/i, "/ess") || "/ess";
}

const OPTIONS: { value: Workspace; label: string }[] = [
  { value: "employee", label: "My HR" },
  { value: "manager", label: "Work" },
];

/**
 * "My HR" (employee self-service) vs "Work" (manager/admin) toggle.
 * Only rendered for people who can use both workspaces.
 */
export function WorkspaceSwitch({ className }: { className?: string }) {
  const { workspace, setWorkspace, canEmployee, canManager, isSwitching } =
    useWorkspace();
  const { update } = useSession();
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (!(canEmployee && canManager)) return null;
  if (isSwitching) return <Loading />;

  const go = async (to: Workspace) => {
    if (busy || to === workspace) return;
    setBusy(true);
    try {
      await update({ activeWorkspace: to });
      const nextPath = mapTwinPath(pathname, to);
      window.localStorage.setItem(
        to === "manager" ? "last_mgr" : "last_emp",
        nextPath,
      );
      setWorkspace(to);
      router.push(nextPath);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="tablist"
      aria-label="Workspace"
      className={cn("items-center rounded-xl bg-tint-strong p-1", className)}
    >
      {OPTIONS.map(({ value, label }) => {
        const selected = workspace === value;
        return (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={selected}
            disabled={busy}
            onClick={() => go(value)}
            className={cn(
              "h-9 cursor-pointer rounded-[9px] px-3.5 text-sm font-semibold transition-colors disabled:cursor-progress",
              focusRing,
              selected
                ? "bg-white text-ink shadow-[0_1px_2px_rgba(20,33,43,0.12)]"
                : "text-ink-2 hover:text-ink",
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
