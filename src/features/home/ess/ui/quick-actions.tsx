"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import {
  BoxIcon,
  CalendarIcon,
  MessageIcon,
  ReceiptIcon,
  TargetIcon,
  WalletIcon,
  type IconComponent,
} from "@/shared/ui/icons";
import { hasPermission } from "@/shared/utils/has-permission";

const ACTIONS: {
  label: string;
  href: string;
  icon: IconComponent;
  permissions: string[];
}[] = [
  {
    label: "Request leave",
    href: "/ess/leave/request",
    icon: CalendarIcon,
    permissions: ["ess.login", "leave.request.create"],
  },
  {
    label: "Claim reimbursement",
    href: "/ess/reimbursements/request",
    icon: ReceiptIcon,
    permissions: ["ess.login", "expenses.read"],
  },
  {
    label: "Salary advance",
    href: "/ess/loans/request",
    icon: WalletIcon,
    permissions: ["ess.login", "salary_advance.request"],
  },
  {
    label: "Request asset",
    href: "/ess/assets/request",
    icon: BoxIcon,
    permissions: ["ess.login", "assets.request.read"],
  },
  {
    label: "My tasks",
    href: "/ess/performance/goals",
    icon: TargetIcon,
    permissions: ["ess.login", "performance.goals.read"],
  },
  {
    label: "Feedback",
    href: "/ess/performance/feedback",
    icon: MessageIcon,
    permissions: ["ess.login", "performance.reviews.submit_self"],
  },
];

/** Swipeable on phones, a single row of tiles on wider screens. */
export function QuickActions({ className }: { className?: string }) {
  const { data: session } = useSession();
  const permissions = session?.permissions ?? [];
  const actions = ACTIONS.filter((action) => hasPermission(permissions, action.permissions));

  if (actions.length === 0) return null;

  return (
    <section aria-label="Quick actions" className={cn("min-w-0", className)}>
      <ul className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 md:grid-cols-6">
        {actions.map(({ label, href, icon: Icon }) => (
          <li key={href} className="w-[92px] shrink-0 sm:w-auto">
            <Link
              href={href}
              className={cn(
                "group flex h-full flex-col items-center gap-2.5 rounded-2xl border border-line-soft bg-white px-2 py-3.5 text-center no-underline transition-colors hover:border-primary",
                focusRing,
              )}
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon className="size-[21px]" />
              </span>
              <span className="text-[13px] font-semibold leading-tight text-ink">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
