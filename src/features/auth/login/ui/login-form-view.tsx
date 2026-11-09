"use client";

import Link from "next/link";

import { Form, FormControl, FormField, FormItem } from "@/shared/ui/form";
import {
  ArrowRightIcon,
  AuthAlert,
  AuthButton,
  AuthFormMessage,
  AuthHeaderLink,
  AuthHeading,
  AuthInput,
  AuthLabel,
  AuthPasswordInput,
  AuthShell,
  LockIcon,
  MailIcon,
  authCheckboxClass,
  authTextLinkClass,
} from "@/features/auth/shared";

import { useLogin } from "../hooks/use-login";

export function LoginFormView() {
  const { form, error, onSubmit } = useLogin();

  return (
    <AuthShell
      aside="welcome"
      mobileBrand
      headerAction={
        <AuthHeaderLink
          prompt="New to Centa?"
          href="/signup"
          label="Create account"
        />
      }
    >
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-6 sm:gap-7"
        >
          <AuthHeading
            title="Welcome back"
            description="Log in to your Centa workspace."
          />

          {error ? <AuthAlert title="That didn’t work.">{error}</AuthAlert> : null}

          <div className="flex flex-col gap-[18px] sm:gap-5">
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

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-baseline justify-between gap-3">
                    <AuthLabel>Password</AuthLabel>
                    <Link
                      href="/forgot-password"
                      className={`${authTextLinkClass} text-sm`}
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <FormControl>
                    <AuthPasswordInput
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      leftIcon={<LockIcon />}
                      {...field}
                    />
                  </FormControl>
                  <AuthFormMessage />
                </FormItem>
              )}
            />

            <label className="flex min-h-6 cursor-pointer items-center gap-2.5 text-sm text-ink-2">
              <input
                type="checkbox"
                name="rememberMe"
                className={authCheckboxClass}
              />
              Keep me logged in on this device
            </label>
          </div>

          <AuthButton
            type="submit"
            isLoading={form.formState.isSubmitting}
            loadingText="Logging you in…"
          >
            Log in
            <ArrowRightIcon strokeWidth={2} />
          </AuthButton>
        </form>
      </Form>
    </AuthShell>
  );
}
