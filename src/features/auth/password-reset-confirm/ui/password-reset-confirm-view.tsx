"use client";

import { useState } from "react";
import { useWatch } from "react-hook-form";

import { Form, FormControl, FormField, FormItem } from "@/shared/ui/form";
import {
  AuthAlert,
  AuthButton,
  AuthFormMessage,
  AuthHeading,
  AuthIconTile,
  AuthLabel,
  AuthPasswordInput,
  AuthShell,
  LinkExpiredView,
  LockIcon,
  PasswordChecklist,
  getLinkProblem,
} from "@/features/auth/shared";

import { usePasswordResetConfirm } from "../hooks/use-password-reset-confirm";

export function PasswordResetConfirmView({ token }: { token: string }) {
  const { form, error, onSubmit } = usePasswordResetConfirm(token);
  const [showPasswords, setShowPasswords] = useState(false);
  const [password, confirmation] = useWatch({
    control: form.control,
    name: ["password", "password_confirmation"],
  });

  const linkProblem = getLinkProblem(error);
  if (linkProblem) return <LinkExpiredView problem={linkProblem} />;

  return (
    <AuthShell aside="reset">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-7"
        >
          <AuthHeading
            icon={<AuthIconTile icon={LockIcon} />}
            title="Set a new password"
            description="Pick something secure that you don’t use anywhere else."
          />

          <div className="flex flex-col gap-[18px]">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <AuthLabel>New password</AuthLabel>
                  <FormControl>
                    <AuthPasswordInput
                      autoComplete="new-password"
                      placeholder="Create a password"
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
                  <AuthLabel>Confirm new password</AuthLabel>
                  <FormControl>
                    <AuthPasswordInput
                      autoComplete="new-password"
                      placeholder="Type it again"
                      visible={showPasswords}
                      hideToggle
                      {...field}
                    />
                  </FormControl>
                  <AuthFormMessage />
                </FormItem>
              )}
            />

            <PasswordChecklist
              password={password}
              confirmation={confirmation}
            />
          </div>

          {error ? <AuthAlert>{error}</AuthAlert> : null}

          <AuthButton
            type="submit"
            isLoading={form.formState.isSubmitting}
            loadingText="Updating password…"
          >
            Update password
          </AuthButton>
        </form>
      </Form>
    </AuthShell>
  );
}
