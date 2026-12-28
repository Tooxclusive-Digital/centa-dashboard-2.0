// src/types/next-auth.d.ts
import type { DefaultSession } from "next-auth";

export type BackendTokens = {
  accessToken: string;
  /** Null in a CentaHR support session, which is never renewed. */
  refreshToken: string | null;
  expiresIn: number;
};

export type Checklist = {
  staff: boolean;
  payroll: boolean;
  performance: boolean;
  hiring: boolean;
  attendance: boolean;
  leave: boolean;
};

export type Workspace = "employee" | "manager";

/** Set when CentaHR support is working in the account, with its consent. */
export type SupportSession = {
  grantId: string;
  companyName: string;
  operatorName: string;
  /** When this session's token runs out. */
  endsAt: string;
  /** When the company's approval runs out. */
  accessUntil: string | null;
};

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      email?: string;
      companyId?: string;

      firstName?: string;
      lastName?: string;
      role?: string;
      avatar?: string;
      employmentStatus?: string;

      name?: string;
    };

    backendTokens?: BackendTokens;

    permissions?: string[];
    checklist?: Checklist;
    activeWorkspace?: Workspace;
    employeeId?: string | null;
    userAccountId?: string | null;
    /**
     * Their login's ID, which chat, posts and interviews know people by. Not
     * `user.id`: that's their employee ID, and it's null without a record.
     */
    loginId?: string | null;
    support?: SupportSession | null;
  }
}

// next-auth v5 reads JWT from @auth/core: augmenting "next-auth/jwt" had no effect.
declare module "@auth/core/jwt" {
  interface JWT {
    user?: {
      id: string;
      email?: string;
      companyId?: string;

      firstName?: string;
      lastName?: string;
      role?: string;
      avatar?: string;
      employmentStatus?: string;

      name?: string;
    };

    backendTokens?: BackendTokens;

    permissions?: string[];
    checklist?: Checklist;
    activeWorkspace?: Workspace;
    employeeId?: string | null;
    userAccountId?: string | null;
    support?: SupportSession | null;

    accessTokenExpires?: number;
  }
}

export {};
