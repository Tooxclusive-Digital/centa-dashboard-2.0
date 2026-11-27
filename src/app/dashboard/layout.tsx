"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import { canUseDashboard } from "@/features/app-shell/config/app-nav";
import { AdminShell } from "@/features/app-shell/ui/admin-shell";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

import { TourProvider } from "@/features/tour/TourProvider";
// import { ZendeskWidget } from "@/shared/widgets/zendesk";

export default function AdminChromeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { data: session, status } = useSession();

  const fallbackEmployeeRoute = useMemo(() => {
    const user = session?.user;
    const employmentStatus = user?.employmentStatus;
    return employmentStatus === "onboarding" ? "/onboarding" : "/ess";
  }, [session?.user]);

  const allowed = useMemo(() => {
    const user = session?.user;
    return canUseDashboard(user?.role);
  }, [session?.user]);

  useEffect(() => {
    // This guard is mostly redundant because server layout blocks already.
    if (status === "loading") return;

    if (status === "unauthenticated") {
      if (window.location.pathname !== "/login") router.replace("/login");
      return;
    }

    if (!allowed) {
      if (window.location.pathname !== fallbackEmployeeRoute) {
        router.replace(fallbackEmployeeRoute);
      }
    }
  }, [status, allowed, router, fallbackEmployeeRoute]);

  // While loading / redirecting, render nothing
  if (status === "loading") return null;
  if (status === "unauthenticated") return null;
  if (!allowed) return null;

  return (
    <AdminShell>
      {/* <ZendeskWidget /> */}
      <TourProvider>{children}</TourProvider>
    </AdminShell>
  );
}
