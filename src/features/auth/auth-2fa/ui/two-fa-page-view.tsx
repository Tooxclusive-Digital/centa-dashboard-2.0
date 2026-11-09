"use client";

import {
  AuthAlert,
  AuthHeaderLink,
  AuthHeading,
  AuthIconTile,
  AuthShell,
  AuthSuccessNote,
  AuthTextButton,
  ShieldCheckIcon,
} from "@/features/auth/shared";

import { useTwoFA } from "../hooks/use-two-fa";
import { TwoFAForm } from "./two-fa-form";

/** "ada@acme.ng" → "a••••@acme.ng" so the full address isn't on screen. */
function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  return `${local[0]}••••@${domain}`;
}

export function TwoFAPageView() {
  const {
    email,
    form,
    verifyError,
    resendError,
    resendVisible,
    handleCodeSubmit,
    handleResendCode,
  } = useTwoFA();

  return (
    <AuthShell
      aside="welcome"
      headerAction={<AuthHeaderLink href="/login" label="Back to log in" back />}
    >
      <div className="flex flex-col gap-7">
        <AuthHeading
          icon={<AuthIconTile icon={ShieldCheckIcon} />}
          title="Confirm it’s you"
          description={
            <>
              Keeping your team’s data safe matters to us. Enter the 6-digit
              code we sent to{" "}
              {email ? (
                <strong className="font-semibold text-ink">
                  {maskEmail(email)}
                </strong>
              ) : (
                "your email"
              )}
              .
            </>
          }
        />

        <div className="flex flex-col gap-3.5">
          <TwoFAForm
            form={form}
            onSubmit={handleCodeSubmit}
            verifyError={verifyError}
          />

          {resendVisible ? (
            <AuthSuccessNote>A new code is on its way.</AuthSuccessNote>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm text-ink-2">
              <span>Didn’t get it?</span>
              <AuthTextButton onClick={handleResendCode}>
                Send a new code
              </AuthTextButton>
            </div>
          )}

          {resendError ? <AuthAlert>{resendError}</AuthAlert> : null}
        </div>
      </div>
    </AuthShell>
  );
}
