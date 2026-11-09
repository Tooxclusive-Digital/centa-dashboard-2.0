import * as React from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckIcon,
  ClockIcon,
  SpinnerIcon,
  type AuthIconProps,
} from "@/shared/ui/icons";

type IconComponent = React.ComponentType<AuthIconProps>;

/** Keyboard focus ring shared by every interactive auth control. */
export const authFocusRing =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary/35";

/** Inline text link (e.g. "Forgot password?", "Log in"). */
export const authTextLinkClass = cn(
  "rounded-sm font-semibold text-primary no-underline transition-colors hover:text-[#00454E]",
  authFocusRing,
);

/* ----------------------------------------------------------------------------
 * Heading
 * ------------------------------------------------------------------------- */

export function AuthHeading({
  title,
  description,
  icon,
  size = "default",
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  /** `compact` = 38px title (sign-up), `default` = 40px. */
  size?: "default" | "compact";
}) {
  return (
    <div className="flex flex-col gap-[18px]">
      {icon}
      <div className="flex flex-col gap-2 sm:gap-2.5">
        <h1
          className={cn(
            "font-display text-[32px] font-semibold leading-[1.1] tracking-[-0.025em] text-ink sm:leading-[1.08]",
            size === "compact" ? "sm:text-[38px]" : "sm:text-[40px]",
          )}
        >
          {title}
        </h1>
        {description ? (
          <p className="text-[15px] leading-normal text-ink-2 sm:text-base sm:leading-[1.55]">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Icon tile (56px rounded square above a heading)
 * ------------------------------------------------------------------------- */

const TILE_TONES = {
  teal: "bg-primary-soft text-primary",
  success: "bg-success-soft text-success-ink",
  danger: "bg-[#FFECEE] text-[#B32638]",
} as const;

export function AuthIconTile({
  icon: Icon,
  tone = "teal",
}: {
  icon: IconComponent;
  tone?: keyof typeof TILE_TONES;
}) {
  return (
    <div
      className={cn(
        "flex size-14 items-center justify-center rounded-2xl",
        TILE_TONES[tone],
      )}
    >
      <Icon className="size-7" />
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Alerts
 * ------------------------------------------------------------------------- */

export function AuthAlert({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-[#F7C3CA] bg-danger-soft px-4 py-3.5 text-sm leading-normal text-danger-ink"
    >
      <AlertCircleIcon className="mt-px" strokeWidth={2} />
      <span>
        {title ? <strong className="font-semibold">{title} </strong> : null}
        {children}
      </span>
    </div>
  );
}

export function AuthSuccessNote({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 rounded-xl bg-success-soft px-3.5 py-2.5 text-sm font-medium text-success-ink"
    >
      <CheckIcon className="size-[18px]" strokeWidth={2.2} />
      {children}
    </div>
  );
}

export function AuthInfoNote({
  icon: Icon = ClockIcon,
  children,
}: {
  icon?: IconComponent;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-surface px-4 py-3.5 text-sm leading-normal text-ink-2">
      <Icon className="mt-px text-[#5B6774]" />
      <span>{children}</span>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Buttons
 * ------------------------------------------------------------------------- */

export const authButtonVariants = cva(
  cn(
    "inline-flex h-[52px] cursor-pointer items-center justify-center gap-2 rounded-xl text-base font-semibold no-underline transition-colors disabled:cursor-not-allowed [&_svg]:size-[18px]",
    authFocusRing,
  ),
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-white shadow-[0_6px_16px_rgba(0,98,111,0.22)] hover:bg-primary-hover hover:text-white disabled:opacity-85",
        secondary:
          "border-[1.5px] border-line bg-white px-5 text-ink hover:bg-[#F3F5F7] hover:text-ink disabled:opacity-60",
      },
      width: {
        full: "w-full",
        auto: "",
      },
    },
    defaultVariants: { variant: "primary", width: "full" },
  },
);

type AuthButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof authButtonVariants> & {
    isLoading?: boolean;
    /** Label shown next to the spinner while `isLoading`. */
    loadingText?: string;
  };

export const AuthButton = React.forwardRef<HTMLButtonElement, AuthButtonProps>(
  (
    {
      className,
      variant,
      width,
      isLoading = false,
      loadingText,
      disabled,
      type = "button",
      children,
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        authButtonVariants({ variant, width }),
        isLoading && "cursor-progress gap-2.5",
        className,
      )}
      {...props}
    >
      {isLoading ? (
        <>
          <SpinnerIcon className="animate-spin" strokeWidth={2.4} />
          {loadingText ?? children}
        </>
      ) : (
        children
      )}
    </button>
  ),
);
AuthButton.displayName = "AuthButton";

export function AuthButtonLink({
  className,
  variant,
  width,
  ...props
}: React.ComponentProps<typeof Link> &
  VariantProps<typeof authButtonVariants>) {
  return (
    <Link
      className={cn(authButtonVariants({ variant, width }), className)}
      {...props}
    />
  );
}

/** Small inline action such as "Resend code" (44px tall touch target). */
export const AuthTextButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, type = "button", ...props }, ref) => (
  <button
    ref={ref}
    type={type}
    className={cn(
      "inline-flex h-11 cursor-pointer items-center rounded-[10px] px-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-60",
      authFocusRing,
      className,
    )}
    {...props}
  />
));
AuthTextButton.displayName = "AuthTextButton";

/* ----------------------------------------------------------------------------
 * Header action (top-right of the form column)
 * ------------------------------------------------------------------------- */

export function AuthHeaderLink({
  prompt,
  href,
  label,
  back = false,
}: {
  prompt?: string;
  href: string;
  label: string;
  back?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 text-sm text-ink-2">
      {prompt ? <span className="hidden sm:inline">{prompt}</span> : null}
      <Link
        href={href}
        className={cn(
          "inline-flex h-11 items-center gap-2 rounded-full border-[1.5px] border-line px-4 text-sm font-semibold text-ink no-underline transition-colors hover:bg-[#F3F5F7] hover:text-ink sm:px-[18px]",
          authFocusRing,
        )}
      >
        {back ? <ArrowLeftIcon className="size-4" strokeWidth={2} /> : null}
        {label}
      </Link>
    </div>
  );
}
