"use client";

import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";

import { cn } from "@/lib/utils";
import { useFormField } from "@/shared/ui/form";

import { ChevronDownIcon, EyeIcon, EyeOffIcon } from "@/shared/ui/icons";
import { authFocusRing } from "./auth-primitives";

/* ----------------------------------------------------------------------------
 * Labels & messages — must be rendered inside <FormField><FormItem>
 * ------------------------------------------------------------------------- */

export const AuthLabel = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => {
  const { formItemId } = useFormField();
  return (
    <LabelPrimitive.Root
      ref={ref}
      htmlFor={formItemId}
      className={cn("block text-sm font-semibold text-ink", className)}
      {...props}
    />
  );
});
AuthLabel.displayName = "AuthLabel";

/** Helper text under a field; wired to the input's aria-describedby. */
export function AuthFieldHint({ children }: { children: React.ReactNode }) {
  const { formDescriptionId } = useFormField();
  return (
    <p id={formDescriptionId} className="text-[13px] text-ink-3">
      {children}
    </p>
  );
}

/** Validation message for the surrounding field (renders nothing when valid). */
export function AuthFormMessage() {
  const { error, formMessageId } = useFormField();
  if (!error?.message) return null;
  return (
    <p
      id={formMessageId}
      className="text-[13px] font-medium text-danger"
    >
      {String(error.message)}
    </p>
  );
}

/* ----------------------------------------------------------------------------
 * Inputs
 * ------------------------------------------------------------------------- */

export const authInputClass = cn(
  "h-[52px] w-full rounded-xl border-[1.5px] border-line bg-white px-4 font-sans text-base text-ink outline-none",
  "transition-[border-color,box-shadow] placeholder:text-ink-4 hover:border-[#B8C0C9]",
  "focus:border-primary focus:ring-4 focus:ring-primary/14 focus:hover:border-primary",
  "aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/14",
  "read-only:border-line-soft read-only:bg-surface read-only:text-ink-2 read-only:hover:border-line-soft read-only:focus:ring-0",
  "disabled:cursor-not-allowed disabled:opacity-70",
);

type AuthInputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  /** 20px icon shown inside the field on the left. */
  leftIcon?: React.ReactNode;
  /** Element pinned to the right edge (e.g. a show-password button). */
  trailing?: React.ReactNode;
};

export const AuthInput = React.forwardRef<HTMLInputElement, AuthInputProps>(
  ({ className, leftIcon, trailing, ...props }, ref) => (
    <div className="relative">
      {leftIcon ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 flex -translate-y-1/2 text-ink-3 [&_svg]:size-5"
        >
          {leftIcon}
        </span>
      ) : null}
      <input
        ref={ref}
        className={cn(
          authInputClass,
          leftIcon && "pl-[46px]",
          trailing && "pr-14",
          className,
        )}
        {...props}
      />
      {trailing ? (
        <span className="absolute right-1 top-1/2 flex -translate-y-1/2">
          {trailing}
        </span>
      ) : null}
    </div>
  ),
);
AuthInput.displayName = "AuthInput";

type AuthPasswordInputProps = Omit<AuthInputProps, "type" | "trailing"> & {
  /**
   * Control visibility from outside, e.g. so "New password" and
   * "Confirm password" reveal together. Uncontrolled when omitted.
   */
  visible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
  /** Hide the eye button (for a confirm field that follows another toggle). */
  hideToggle?: boolean;
};

export const AuthPasswordInput = React.forwardRef<
  HTMLInputElement,
  AuthPasswordInputProps
>(({ visible, onVisibleChange, hideToggle = false, ...props }, ref) => {
  const [localVisible, setLocalVisible] = React.useState(false);
  const isVisible = visible ?? localVisible;
  const toggle = () => {
    const next = !isVisible;
    if (onVisibleChange) onVisibleChange(next);
    else setLocalVisible(next);
  };

  return (
    <AuthInput
      ref={ref}
      type={isVisible ? "text" : "password"}
      trailing={
        hideToggle ? undefined : (
          <button
            type="button"
            onClick={toggle}
            aria-label={isVisible ? "Hide password" : "Show password"}
            className={cn(
              "flex size-11 cursor-pointer items-center justify-center rounded-[10px] text-[#5B6774] transition-colors hover:bg-surface hover:text-ink",
              authFocusRing,
            )}
          >
            {isVisible ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        )
      }
      {...props}
    />
  );
});
AuthPasswordInput.displayName = "AuthPasswordInput";

export const AuthSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <div className="relative">
    <select
      ref={ref}
      className={cn(
        authInputClass,
        "cursor-pointer appearance-none pr-12",
        className,
      )}
      {...props}
    >
      {children}
    </select>
    <ChevronDownIcon
      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#5B6774]"
      strokeWidth={2}
    />
  </div>
));
AuthSelect.displayName = "AuthSelect";

/** Native checkbox, 18px, brand-tinted. */
export const authCheckboxClass = cn(
  "size-[18px] shrink-0 cursor-pointer accent-primary",
  authFocusRing,
);
