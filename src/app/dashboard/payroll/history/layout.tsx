"use client";

import { usePathname } from "next/navigation";

import BackButton from "@/shared/ui/back-button";

/** A pay run opened from the history goes back to it. */
export default function PayrollHistoryLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  return (
    <>
      {pathname !== "/dashboard/payroll/history" ? (
        <BackButton href="/dashboard/payroll/history" label="Back to payroll history" className="mb-0" />
      ) : null}
      {children}
    </>
  );
}
