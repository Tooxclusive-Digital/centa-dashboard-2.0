"use client";

import * as React from "react";
import { OTPInput, OTPInputContext, REGEXP_ONLY_DIGITS } from "input-otp";

import { cn } from "@/lib/utils";

type AuthOtpProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "maxLength" | "children"
> & {
  value?: string;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  /** Number of digits. Centa codes are 6. */
  length?: number;
  invalid?: boolean;
};

/**
 * One-time code entry: six equal boxes backed by a single real input, so
 * typing, pasting, autofill (`one-time-code`) and screen readers all work.
 */
export const AuthOtp = React.forwardRef<HTMLInputElement, AuthOtpProps>(
  ({ length = 6, invalid = false, value, onChange, ...props }, ref) => (
    <OTPInput
      ref={ref}
      maxLength={length}
      value={value ?? ""}
      onChange={onChange}
      pattern={REGEXP_ONLY_DIGITS}
      inputMode="numeric"
      autoComplete="one-time-code"
      aria-invalid={invalid || undefined}
      containerClassName="flex w-full items-center gap-2 sm:gap-2.5 has-[:disabled]:opacity-60"
      {...props}
    >
      {Array.from({ length }, (_, index) => (
        <OtpSlot key={index} index={index} invalid={invalid} />
      ))}
    </OTPInput>
  ),
);
AuthOtp.displayName = "AuthOtp";

function OtpSlot({ index, invalid }: { index: number; invalid: boolean }) {
  const { slots } = React.useContext(OTPInputContext);
  const { char, isActive, hasFakeCaret } = slots[index];

  return (
    <div
      className={cn(
        "relative flex h-16 min-w-0 flex-1 items-center justify-center rounded-xl border-[1.5px] bg-white text-[26px] font-semibold text-ink transition-[border-color,box-shadow]",
        isActive
          ? "z-10 border-primary ring-4 ring-primary/14"
          : invalid
            ? "border-danger"
            : "border-line",
      )}
    >
      {char}
      {hasFakeCaret ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-7 w-px animate-pulse bg-ink" />
        </div>
      ) : null}
    </div>
  );
}
