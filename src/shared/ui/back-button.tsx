import * as React from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

import { focusRing } from "./focus-ring";
import { ArrowLeftIcon } from "./icons";

interface BackButtonProps {
  href: string;
  label?: React.ReactNode;
  className?: string;
}

/** Round arrow plus label; the arrow fills teal and nudges left on hover. */
export default function BackButton({
  href,
  label = "Back",
  className,
}: BackButtonProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group mb-5 inline-flex w-fit items-center gap-2.5 rounded-full py-0.5 pr-3 text-sm font-semibold text-ink-2 no-underline transition-colors hover:text-ink",
        focusRing,
        className,
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line-soft bg-white text-ink-2 shadow-[0_1px_2px_rgba(20,33,43,0.06)] transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-white">
        <ArrowLeftIcon
          className="size-[18px] transition-transform group-hover:-translate-x-0.5"
          strokeWidth={2}
        />
      </span>
      {label}
    </Link>
  );
}
