"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiInfo, FiLoader } from "react-icons/fi";
import { Toaster as Sonner } from "sonner";

const BELOW_LG = "(max-width: 1023px)";

/** Below 1024px the portal has a bottom tab bar (see ess-tab-bar). */
function useBelowLg() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(BELOW_LG);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(BELOW_LG).matches,
    () => false,
  );
}

/**
 * The app's toasts (sonner), bottom right. Always a solid colour, never
 * white or grey: green for success, red for errors, amber for warnings and
 * Centa's dark teal for everything else. On portal pages with the bottom
 * tab bar they sit above it. Show one with `toast.success(...)`,
 * `toast.error(...)` or `toast(...)` from "sonner".
 */
export function Toaster() {
  const pathname = usePathname();
  const belowLg = useBelowLg();
  const overTabBar = Boolean(pathname?.startsWith("/ess")) && belowLg;
  const tabBar = "calc(80px + env(safe-area-inset-bottom))";

  return (
    <Sonner
      position="bottom-right"
      closeButton
      visibleToasts={4}
      gap={10}
      offset={{ bottom: overTabBar ? tabBar : 24, right: 24 }}
      mobileOffset={{ bottom: overTabBar ? tabBar : 16, left: 12, right: 12 }}
      icons={{
        success: <FiCheckCircle />,
        error: <FiAlertCircle />,
        warning: <FiAlertTriangle />,
        info: <FiInfo />,
        loading: <FiLoader className="animate-spin" />,
      }}
      style={
        {
          // The neutral toast: Centa's dark teal panel.
          "--normal-bg": "#0d3b41",
          "--normal-text": "#ffffff",
          "--normal-border": "#0d3b41",
          "--border-radius": "14px",
          "--width": "380px",
        } as React.CSSProperties
      }
      toastOptions={{
        style: { fontFamily: "var(--font-sans)" },
        classNames: {
          toast: "group gap-3 px-4 py-3.5 shadow-[0_14px_36px_rgba(13,59,65,0.28)]",
          title: "text-sm font-semibold leading-snug",
          description: "text-[13px] leading-snug !text-current opacity-90",
          icon: "text-[18px]",
          success: "!border-success !bg-success !text-white",
          error: "!border-danger !bg-danger !text-white",
          warning: "!border-warning !bg-warning !text-ink",
          info: "!border-primary !bg-primary !text-white",
          closeButton:
            "!border-white/40 !bg-black/25 !text-white hover:!bg-black/40 group-data-[type=warning]:!text-ink",
        },
      }}
    />
  );
}
