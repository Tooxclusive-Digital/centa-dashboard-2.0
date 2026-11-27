"use client";

import { format } from "date-fns";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import { UserPlusIcon, WalletIcon } from "@/shared/ui/icons";

import { timeOfDay } from "../model/format";

const buttonBase = cn(
  "inline-flex h-11 items-center gap-2 rounded-xl text-[14.5px] font-semibold no-underline transition-colors",
  focusRing,
);

export function GreetingHeader({
  firstName,
  showActions,
  avatar,
  trailing,
}: {
  firstName?: string;
  showActions: boolean;
  /** Shown beside the greeting, e.g. on the employee home. */
  avatar?: React.ReactNode;
  /** Shown before the actions, e.g. your clock on the dashboard home. */
  trailing?: React.ReactNode;
}) {
  const now = new Date();

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3.5">
        {avatar}
        <div className="flex flex-col gap-1.5">
        <p className="text-sm text-ink-3">{format(now, "EEEE, d MMMM yyyy")}</p>
        <h1 className="font-display text-[28px] font-semibold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[34px] sm:leading-[1.1]">
          Good {timeOfDay(now)}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        </div>
      </div>

      {trailing || showActions ? (
        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          {trailing}
          {showActions ? (
          <div className="flex w-full gap-2.5 sm:w-auto">
          <Link
            href="/dashboard/employees/invite"
            className={cn(
              buttonBase,
              "flex-1 justify-center border-[1.5px] border-line bg-white px-4 text-ink hover:bg-tint hover:text-ink sm:flex-none",
            )}
          >
            <UserPlusIcon className="size-[18px]" strokeWidth={1.9} />
            <span className="sm:hidden">Invite</span>
            <span className="hidden sm:inline">Invite employees</span>
          </Link>
          <Link
            href="/dashboard/payroll"
            className={cn(
              buttonBase,
              "flex-[1.3] justify-center bg-primary px-[18px] text-white shadow-[0_6px_16px_rgba(0,98,111,0.22)] hover:bg-primary-hover hover:text-white sm:flex-none",
            )}
          >
            <WalletIcon className="size-[18px]" strokeWidth={1.9} />
            Run payroll
          </Link>
          </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
