import * as React from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import ApplicationLogo from "@/shared/ui/applicationLogo";

import { BrandRing } from "@/shared/ui/brand-ring";

import { AuthAside, type AuthAsideVariant } from "./auth-aside";
import { authFocusRing } from "./auth-primitives";

import { CENTA_LOGO_SRC } from "@/shared/constants/brand";

export { CENTA_LOGO_SRC };

const CONTENT_WIDTHS = {
  default: "max-w-[420px]",
  medium: "max-w-[440px]",
  wide: "max-w-[520px]",
} as const;

type AuthShellProps = {
  children: React.ReactNode;
  /** Which brand panel to show on the right (desktop ≥1024px). */
  aside: AuthAsideVariant;
  /** Top-right action, usually an <AuthHeaderLink />. */
  headerAction?: React.ReactNode;
  /**
   * Max width of the form column: `default` 420px (single-field screens),
   * `medium` 440px (link expired), `wide` 520px (sign-up, two-column rows).
   */
  width?: keyof typeof CONTENT_WIDTHS;
  /** Compact brand strip shown above the form below 1024px (log in). */
  mobileBrand?: boolean;
};

/**
 * Split-screen frame shared by every auth screen: form column on white,
 * deep-teal brand panel on the right that hides below 1024px.
 */
export function AuthShell({
  children,
  aside,
  headerAction,
  width = "default",
  mobileBrand = false,
}: AuthShellProps) {
  return (
    <div className="flex min-h-dvh gap-4 p-2 sm:p-4">
      <main className="flex min-w-0 flex-[1.1_1_520px] flex-col px-[clamp(8px,3vw,40px)] py-4">
        <header className="flex min-h-14 flex-wrap items-center justify-between gap-4">
          <ApplicationLogo
            className="h-7 w-[81px] sm:h-[34px] sm:w-[98px]"
            src={CENTA_LOGO_SRC}
            alt="Centa"
          />
          {headerAction}
        </header>

        {mobileBrand ? <MobileBrandStrip /> : null}

        <div
          className={cn(
            "flex flex-1 items-center justify-center py-7 sm:py-12",
            width === "wide" && "sm:py-10",
          )}
        >
          <div className={cn("w-full", CONTENT_WIDTHS[width])}>
            {children}
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13px] text-ink-3 sm:justify-between sm:gap-3">
          <span>
            © {new Date().getFullYear()} Centa HR
            <span className="hidden sm:inline">. All rights reserved.</span>
          </span>
          <Link
            href="/privacy"
            className={cn(
              "rounded-sm text-ink-3 no-underline transition-colors hover:text-ink",
              authFocusRing,
            )}
          >
            Privacy policy
          </Link>
        </footer>
      </main>

      <AuthAside variant={aside} />
    </div>
  );
}

function MobileBrandStrip() {
  return (
    <div className="relative mt-[22px] flex h-32 items-end overflow-hidden rounded-[20px] bg-panel p-5 lg:hidden">
      <BrandRing className="-right-[72px] -top-[46px] size-[220px]" />
      <p className="relative max-w-[220px] font-display text-[22px] font-semibold leading-[1.1] tracking-[-0.02em] text-cream">
        Powering payroll, empowering people.
      </p>
    </div>
  );
}
