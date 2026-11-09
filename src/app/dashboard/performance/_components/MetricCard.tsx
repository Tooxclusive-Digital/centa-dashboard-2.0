"use client";

import React, { ReactNode } from "react";

interface MetricCardProps {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}

/** Stat tile whose value area is free-form (e.g. a number plus a progress bar). */
export function MetricCard({ icon, label, children }: MetricCardProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-line-soft bg-white px-5 py-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-ink-2">{label}</p>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
          {icon}
        </span>
      </div>
      <div className="my-auto">{children}</div>
    </div>
  );
}
