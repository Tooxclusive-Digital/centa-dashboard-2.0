"use client";

import { useState } from "react";

import { Form, FormControl, FormField, FormItem } from "@/shared/ui/form";
import {
  ArrowRightIcon,
  AuthAlert,
  AuthButton,
  AuthFieldHint,
  AuthFormMessage,
  AuthHeading,
  AuthInput,
  AuthLabel,
  AuthPasswordInput,
  AuthShell,
  LinkExpiredView,
  LockIcon,
  PlusIcon,
  SpinnerIcon,
  getLinkProblem,
} from "@/features/auth/shared";

import { useVerifyInvitation } from "../hooks/use-verify-invitation";

/** Decorative "you + your team" mark above the invitation heading. */
function TeamMark() {
  return (
    <div aria-hidden="true" className="flex items-center">
      <span className="flex size-12 items-center justify-center rounded-full border-[3px] border-white bg-orange-soft text-[15px] font-bold text-orange-ink">
        TA
      </span>
      <span className="-ml-3 flex size-12 items-center justify-center rounded-full border-[3px] border-white bg-violet-soft text-[15px] font-bold text-violet-ink">
        CE
      </span>
      <span className="-ml-3 flex size-12 items-center justify-center rounded-full border-[3px] border-white bg-primary text-white">
        <PlusIcon className="size-[22px]" strokeWidth={2} />
      </span>
    </div>
  );
}

export function VerifyInvitationView({ token }: { token: string }) {
  const { form, loading, error, onSubmit } = useVerifyInvitation(token);
  const [showPasswords, setShowPasswords] = useState(false);

  if (loading) {
    return (
      <AuthShell aside="invite">
        <div
          role="status"
          className="flex flex-col items-center gap-4 py-10 text-center"
        >
          <SpinnerIcon
            className="size-8 animate-spin text-primary"
            strokeWidth={2.4}
          />
          <div className="flex flex-col gap-1.5">
            <p className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
              Checking your invitation…
            </p>
            <p className="text-ink-2">This only takes a moment.</p>
          </div>
        </div>
      </AuthShell>
    );
  }

  // Hard error: the token was rejected before we could load the invited email.
  if (error && !form.getValues("email")) {
    return <LinkExpiredView problem={getLinkProblem(error) ?? "invalid"} />;
  }

  return (
    <AuthShell aside="invite">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-7"
        >
          <AuthHeading
            icon={<TeamMark />}
            title="You’re invited to Centa"
            description="Set a password to activate your account and join your team."
          />

          <div className="flex flex-col gap-[18px]">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <AuthLabel>Email</AuthLabel>
                  <FormControl>
                    <AuthInput
                      type="email"
                      readOnly
                      aria-readonly="true"
                      trailing={
                        <span className="flex size-11 items-center justify-center text-ink-3">
                          <LockIcon
                            className="size-[18px]"
                            role="img"
                            aria-label="Locked"
                          />
                        </span>
                      }
                      {...field}
                    />
                  </FormControl>
                  <AuthFormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <AuthLabel>Create a password</AuthLabel>
                  <FormControl>
                    <AuthPasswordInput
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      visible={showPasswords}
                      onVisibleChange={setShowPasswords}
                      {...field}
                    />
                  </FormControl>
                  <AuthFormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password_confirmation"
              render={({ field }) => (
                <FormItem>
                  <AuthLabel>Confirm password</AuthLabel>
                  <FormControl>
                    <AuthPasswordInput
                      autoComplete="new-password"
                      placeholder="Type it again"
                      visible={showPasswords}
                      hideToggle
                      {...field}
                    />
                  </FormControl>
                  <AuthFieldHint>
                    Use at least 8 characters. Both passwords need to match.
                  </AuthFieldHint>
                  <AuthFormMessage />
                </FormItem>
              )}
            />
          </div>

          {error ? <AuthAlert>{error}</AuthAlert> : null}

          <AuthButton
            type="submit"
            isLoading={form.formState.isSubmitting}
            loadingText="Activating your account…"
          >
            Activate account
            <ArrowRightIcon strokeWidth={2} />
          </AuthButton>
        </form>
      </Form>
    </AuthShell>
  );
}
