import * as React from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

import { focusRing } from "./focus-ring";

const ROW_CLASS = "flex w-full flex-col gap-3 p-4 text-left no-underline";

/** App-style list row, used by tables on phones (DataTable's `mobileRow`). */
export function MobileRow({
  title,
  subtitle,
  trailing,
  details,
  href,
  onClick,
  children,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Top right, usually a status badge. */
  trailing?: React.ReactNode;
  details?: { label: string; value: React.ReactNode }[];
  href?: string;
  onClick?: () => void;
  children?: React.ReactNode;
}) {
  const body = (
    <>
      <span className="flex items-start justify-between gap-3">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-[14.5px] font-semibold text-ink first-letter:uppercase">
            {title}
          </span>
          {subtitle ? <span className="truncate text-[13px] text-ink-3">{subtitle}</span> : null}
        </span>
        {trailing ? <span className="shrink-0">{trailing}</span> : null}
      </span>

      {details?.length ? (
        <span className="flex flex-col gap-1.5">
          {details.map(({ label, value }) => (
            <span key={label} className="flex items-center justify-between gap-3 text-[13px]">
              <span className="text-ink-3">{label}</span>
              <span className="min-w-0 truncate font-medium tabular-nums text-ink">{value}</span>
            </span>
          ))}
        </span>
      ) : null}

      {children}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cn(ROW_CLASS, "active:bg-surface", focusRing)}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(ROW_CLASS, "cursor-pointer active:bg-surface", focusRing)}
      >
        {body}
      </button>
    );
  }
  return <div className={ROW_CLASS}>{body}</div>;
}
