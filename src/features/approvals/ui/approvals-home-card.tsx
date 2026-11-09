"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import { ChevronRightIcon, InboxIcon } from "@/shared/ui/icons";

import { useApprovalsSummary } from "../hooks/use-approvals";

/** On the portal home, for the moment something is waiting. */
export function ApprovalsHomeCard({ className, href = "/ess/approvals" }: { className?: string; href?: string }) {
  const { data } = useApprovalsSummary();
  if (!data?.count) return null;

  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-[20px] border border-line-soft bg-white p-4 no-underline transition-colors hover:border-line",
        focusRing,
        className,
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <InboxIcon aria-hidden className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-ink">
          {data.count} {data.count === 1 ? "approval" : "approvals"} waiting for you
        </span>
        {data.escalated ? <span className="block text-[13px] text-ink-3">{data.escalated} escalated</span> : null}
      </span>
      <ChevronRightIcon aria-hidden className="size-5 shrink-0 text-ink-3" />
    </Link>
  );
}
