"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";

import BackButton from "@/shared/ui/back-button";

export default function Layout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      {pathname !== "/dashboard/payroll/reports" ? (
        <BackButton href="/dashboard/payroll/reports" className="mb-0" label="Back to reports" />
      ) : null}
      {children}
    </>
  );
}
