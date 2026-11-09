"use client";

import { useSearchParams } from "next/navigation";

import { Form, FormControl, FormField, FormItem } from "@/shared/ui/form";
import {
  AuthAlert,
  AuthButton,
  AuthFormMessage,
  AuthHeaderLink,
  AuthHeading,
  AuthIconTile,
  AuthLabel,
  AuthOtp,
  AuthShell,
  AuthSuccessNote,
  AuthTextButton,
  MailIcon,
} from "@/features/auth/shared";

import { useVerifyEmail } from "../hooks/use-verify-email";

export function VerifyEmailView() {
  const { form, error, onSubmit, resendOtp, resending, resendSuccess } =
    useVerifyEmail();
  const email = useSearchParams().get("email");

  return (
    <AuthShell
      aside="verify"
      headerAction={<AuthHeaderLink href="/signup" label="Back" back />}
    >
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-7"
        >
          <AuthHeading
            icon={<AuthIconTile icon={MailIcon} />}
            title="Check your email"
            description={
              <>
                We sent a 6-digit code to{" "}
                {email ? (
                  <strong className="font-semibold text-ink">
                    {email}
                  </strong>
                ) : (
                  "your email"
                )}
                . Enter it below to verify your account.
              </>
            }
          />

          <FormField
            control={form.control}
            name="token"
            render={({ field, fieldState }) => (
              <FormItem className="space-y-2.5">
                <AuthLabel>Verification code</AuthLabel>
                <FormControl>
                  <AuthOtp
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={Boolean(fieldState.error || error)}
                  />
                </FormControl>
                <AuthFormMessage />
              </FormItem>
            )}
          />

          {error ? <AuthAlert>{error}</AuthAlert> : null}

          <div className="flex flex-col gap-3.5">
            <AuthButton
              type="submit"
              isLoading={form.formState.isSubmitting}
              loadingText="Verifying…"
            >
              Verify email
            </AuthButton>

            {resendSuccess ? (
              <AuthSuccessNote>A new code is on its way.</AuthSuccessNote>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm text-ink-2">
                <span>Didn’t get a code?</span>
                <AuthTextButton onClick={resendOtp} disabled={resending}>
                  {resending ? "Sending…" : "Resend code"}
                </AuthTextButton>
              </div>
            )}
          </div>
        </form>
      </Form>
    </AuthShell>
  );
}
