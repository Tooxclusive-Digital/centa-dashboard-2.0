"use client";

import { Controller, type UseFormReturn } from "react-hook-form";

import {
  ArrowRightIcon,
  AuthAlert,
  AuthButton,
  AuthOtp,
} from "@/features/auth/shared";

type TwoFAFormValues = { code: string };

const CODE_INPUT_ID = "two-fa-code";
const CODE_HINT_ID = "two-fa-code-hint";
const CODE_ERROR_ID = "two-fa-code-error";

export function TwoFAForm({
  form,
  onSubmit,
  verifyError,
}: {
  form: UseFormReturn<TwoFAFormValues>;
  onSubmit: (values: TwoFAFormValues) => Promise<void> | void;
  verifyError: string | null;
}) {
  const {
    control,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = form;

  const fieldError = errors.code?.message;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-7"
    >
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-sm font-semibold text-ink">
          <label htmlFor={CODE_INPUT_ID}>Verification code</label>
        </legend>
        <Controller
          control={control}
          name="code"
          rules={{
            required: "Enter the 6-digit code.",
            minLength: { value: 6, message: "Enter all 6 digits." },
          }}
          render={({ field }) => (
            <AuthOtp
              id={CODE_INPUT_ID}
              name={field.name}
              ref={field.ref}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              invalid={Boolean(fieldError || verifyError)}
              aria-describedby={
                fieldError ? `${CODE_HINT_ID} ${CODE_ERROR_ID}` : CODE_HINT_ID
              }
            />
          )}
        />
        <p
          id={CODE_HINT_ID}
          className="text-[13px] leading-normal text-ink-3"
        >
          It can take a minute or two to arrive. Check your spam folder too.
        </p>
        {fieldError ? (
          <p
            id={CODE_ERROR_ID}
            className="text-[13px] font-medium text-danger"
          >
            {fieldError}
          </p>
        ) : null}
      </fieldset>

      {verifyError ? <AuthAlert>{verifyError}</AuthAlert> : null}

      <AuthButton
        type="submit"
        isLoading={isSubmitting}
        loadingText="Verifying…"
      >
        Verify and continue
        <ArrowRightIcon strokeWidth={2} />
      </AuthButton>
    </form>
  );
}
