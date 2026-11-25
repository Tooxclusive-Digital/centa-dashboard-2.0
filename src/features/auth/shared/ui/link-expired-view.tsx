import Link from "next/link";

import { cn } from "@/lib/utils";

import { AuthShell } from "./auth-shell";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ClockIcon,
  KeyIcon,
  UserPlusIcon,
} from "@/shared/ui/icons";
import {
  AuthButtonLink,
  AuthHeading,
  AuthIconTile,
  authFocusRing,
} from "./auth-primitives";

export type LinkProblem = "expired" | "used" | "invalid";

/**
 * Maps a backend token error to a link problem, or null when the error is
 * about something else (e.g. a validation message on the form).
 * Known messages: "Token has expired", "Token has already been used",
 * "Token is not valid", "Invalid or expired invitation."
 */
export function getLinkProblem(message?: string | null): LinkProblem | null {
  if (!message) return null;
  const m = message.toLowerCase();
  if (!m.includes("token") && !m.includes("invitation")) return null;
  if (m.includes("already been used")) return "used";
  if (m.includes("expired")) return "expired";
  if (m.includes("not valid") || m.includes("invalid")) return "invalid";
  return null;
}

const TITLES: Record<LinkProblem, string> = {
  expired: "This link has expired",
  used: "This link has already been used",
  invalid: "This link isn’t valid",
};

export function LinkExpiredView({
  problem = "expired",
}: {
  problem?: LinkProblem;
}) {
  return (
    <AuthShell aside="expired" width="medium">
      <div className="flex flex-col gap-7">
        <AuthHeading
          icon={<AuthIconTile icon={ClockIcon} tone="danger" />}
          title={TITLES[problem]}
          description="Invitation and password reset links only work once, and only for a limited time. Here’s how to get a fresh one."
        />

        <div className="flex flex-col gap-3">
          <Link
            href="/forgot-password"
            className={cn(
              "flex items-center gap-3.5 rounded-2xl border-[1.5px] border-line-soft bg-white p-4 text-ink no-underline transition-colors hover:border-primary hover:bg-subtle hover:text-ink",
              authFocusRing,
            )}
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <KeyIcon className="size-[22px]" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[15px] font-semibold">
                Resetting your password?
              </span>
              <span className="text-sm text-ink-2">
                Request a new reset link
              </span>
            </span>
            <ArrowRightIcon className="text-primary" strokeWidth={2} />
          </Link>

          <div className="flex items-center gap-3.5 rounded-2xl border-[1.5px] border-line-soft bg-white p-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-violet-soft text-violet-ink">
              <UserPlusIcon className="size-[22px]" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[15px] font-semibold">
                Joining your team?
              </span>
              <span className="text-sm leading-[1.45] text-ink-2">
                Ask your HR admin to send you a new invitation.
              </span>
            </span>
          </div>
        </div>

        <AuthButtonLink href="/login" variant="secondary">
          <ArrowLeftIcon strokeWidth={2} />
          Back to log in
        </AuthButtonLink>
      </div>
    </AuthShell>
  );
}
