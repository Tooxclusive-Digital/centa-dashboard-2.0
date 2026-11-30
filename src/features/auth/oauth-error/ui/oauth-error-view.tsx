"use client";

import {
  AlertCircleIcon,
  ArrowLeftIcon,
  AuthButtonLink,
  AuthHeading,
  AuthIconTile,
  AuthShell,
} from "@/features/auth/shared";

import { useOAuthError } from "../hooks/use-oauth-error";

export function OAuthErrorView() {
  const { errorMessage } = useOAuthError();

  return (
    <AuthShell aside="expired">
      <div className="flex flex-col gap-7">
        <AuthHeading
          icon={<AuthIconTile icon={AlertCircleIcon} tone="danger" />}
          title="We couldn’t connect Google"
          description={`${errorMessage} You can try again from Integrations.`}
        />
        <AuthButtonLink href="/dashboard/settings/integrations">
          <ArrowLeftIcon strokeWidth={2} />
          Back to integrations
        </AuthButtonLink>
      </div>
    </AuthShell>
  );
}
