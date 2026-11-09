"use client";

import { useState } from "react";
import Link from "next/link";

import { Form, FormControl, FormField, FormItem } from "@/shared/ui/form";
import {
  ArrowLeftIcon,
  AuthAlert,
  AuthButton,
  AuthButtonLink,
  AuthFormMessage,
  AuthHeaderLink,
  AuthHeading,
  AuthIconTile,
  AuthInfoNote,
  AuthInput,
  AuthLabel,
  AuthShell,
  AuthSuccessNote,
  AuthTextButton,
  InboxIcon,
  KeyIcon,
  MailIcon,
  authTextLinkClass,
} from "@/features/auth/shared";

import { usePasswordReset } from "../hooks/use-password-reset";

export function PasswordResetView() {
  const { form, error, success, onSubmit } = usePasswordReset();
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  if (success) {
    const email = form.getValues("email");

    const sendAnother = async () => {
      setResent(false);
      setResending(true);
      await onSubmit({ email });
      setResending(false);
      setResent(true);
    };

    return (
      <AuthShell aside="recovery-sent">
        <div className="flex flex-col gap-7">
          <AuthHeading
            icon={<AuthIconTile icon={InboxIcon} tone="success" />}
            title="Check your inbox"
            description={
              <>
                We’ve sent a password reset link to{" "}
                <strong className="font-semibold text-ink">{email}</strong>
                . Open it on this device to choose a new password.
              </>
            }
          />

          <AuthInfoNote>
            Not there after a few minutes? Check your spam or promotions
            folder.
          </AuthInfoNote>

          {/* `error` is cleared at the start of every request, so it only
              shows here if the resend itself failed. */}
          {error ? <AuthAlert>{error}</AuthAlert> : null}
          {resent && !error ? (
            <AuthSuccessNote>We’ve sent you another link.</AuthSuccessNote>
          ) : null}

          <div className="flex flex-col gap-3.5">
            <AuthButtonLink href="/login" variant="secondary">
              <ArrowLeftIcon strokeWidth={2} />
              Back to log in
            </AuthButtonLink>
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm text-ink-2">
              <span>Didn’t get the email?</span>
              <AuthTextButton onClick={sendAnother} disabled={resending}>
                {resending ? "Sending…" : "Send another link"}
              </AuthTextButton>
            </div>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      aside="recovery"
      headerAction={<AuthHeaderLink href="/login" label="Back to log in" back />}
    >
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-7"
        >
          <AuthHeading
            icon={<AuthIconTile icon={KeyIcon} />}
            title="Forgot your password?"
            description="No worries. Enter the email you use for Centa and we’ll send you a link to reset it."
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <AuthLabel>Work email</AuthLabel>
                <FormControl>
                  <AuthInput
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    leftIcon={<MailIcon />}
                    {...field}
                  />
                </FormControl>
                <AuthFormMessage />
              </FormItem>
            )}
          />

          {error ? <AuthAlert>{error}</AuthAlert> : null}

          <div className="flex flex-col gap-[18px]">
            <AuthButton
              type="submit"
              isLoading={form.formState.isSubmitting}
              loadingText="Sending link…"
            >
              Send reset link
            </AuthButton>
            <p className="text-center text-sm text-ink-2">
              Remembered it?{" "}
              <Link href="/login" className={authTextLinkClass}>
                Log in
              </Link>
            </p>
          </div>
        </form>
      </Form>
    </AuthShell>
  );
}
