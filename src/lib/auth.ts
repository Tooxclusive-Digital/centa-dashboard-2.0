import NextAuth, { type User } from "next-auth";
import Credentials from "next-auth/providers/credentials";

import type { SupportSession } from "@/types/next-auth";

/**
 * Backend shape your API returns
 */
export type BackendTokens = {
  accessToken: string;
  /** Null in a CentaHR support session, which is never renewed. */
  refreshToken: string | null;
  expiresIn: number; // seconds until access token expires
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

export type CustomUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  companyId: string;
  role: string;
  avatar: string;
  employmentStatus: string;

  // optional account user id for manager workspace switching
  userId?: string | null;

  /** Their employee record, from the API. `id` is a login ID for admins. */
  employeeId?: string | null;

  backendTokens: BackendTokens;
  permissions: string[];
  checklist?: Checklist;
  support?: SupportSession | null;
};

const DEFAULT_CHECKLIST: Checklist = {
  staff: false,
  payroll: false,
  performance: false,
  hiring: false,
  attendance: false,
  leave: false,
};

/** What the client may send with `update()`: display fields, a refreshed token, a workspace. */
type SessionUpdate = {
  user?: { avatar?: string; firstName?: string; lastName?: string };
  backendTokens?: Pick<BackendTokens, "accessToken" | "expiresIn">;
  activeWorkspace?: Workspace;
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },

  providers: [
    Credentials({
      name: "Credentials",
      credentials: {},

      async authorize(credentials) {
        const { user, backendTokens, permissions, checklist, support } = credentials as {
          user?: string;
          backendTokens?: string;
          permissions?: string[]; // may come as array already
          checklist?: string | Checklist;
          /** Only from /support-access/enter, after the backend swapped a code. */
          support?: string;
        };

        if (!user || !backendTokens) return null;

        const parsedUser = JSON.parse(user) as Omit<
          CustomUser,
          "backendTokens"
        >;
        const parsedBackendTokens = JSON.parse(backendTokens) as BackendTokens;

        const parsedChecklist: Checklist | undefined =
          typeof checklist === "string"
            ? (JSON.parse(checklist) as Checklist)
            : (checklist ?? undefined);

        return {
          ...parsedUser,
          backendTokens: parsedBackendTokens,
          permissions: permissions ?? [],
          checklist: parsedChecklist,
          support: support ? (JSON.parse(support) as SupportSession) : null,
        } as User;
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user, trigger, session }) {
      // ─── Initial sign-in ───────────────────────────────────────────────
      if (user) {
        const u = user as CustomUser;

        // Older APIs don't send employeeId; then `id` is the employee ID
        // for staff (and, wrongly, the login ID for admins).
        const employeeId = u.employeeId !== undefined ? u.employeeId : (u.id ?? null);
        const userAccountId = u.userId ?? null;

        token.activeWorkspace = "employee" as Workspace;
        token.employeeId = employeeId;
        token.userAccountId = userAccountId;

        token.user = {
          id: employeeId!,
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          companyId: u.companyId,
          role: u.role,
          avatar: u.avatar,
          employmentStatus: u.employmentStatus,
        };

        token.backendTokens = u.backendTokens;
        token.permissions = u.permissions ?? [];
        token.checklist = u.checklist ?? DEFAULT_CHECKLIST;
        token.support = u.support ?? null;

        // store as an absolute timestamp in ms (recommended)
        token.accessTokenExpires =
          Date.now() + (u.backendTokens?.expiresIn ?? 0) * 1000;

        // ✅ stamp when the refresh token was issued
        token.refreshTokenIssuedAt = Date.now();

        return token;
      }

      // ─── Workspace switch / profile change ─────────────────────────────
      if (trigger === "update") {
        const update = session as SessionUpdate | undefined;

        // Name and picture after the user edits their profile. Only these
        // display fields are taken from the client.
        const profile = update?.user;
        if (profile && token.user) {
          const { avatar, firstName, lastName } = profile;
          token.user = {
            ...token.user,
            ...(avatar ? { avatar } : {}),
            ...(firstName ? { firstName } : {}),
            ...(lastName ? { lastName } : {}),
          };
        }

        const refreshed = update?.backendTokens;

        const current = token.backendTokens as BackendTokens | undefined;

        if (refreshed?.accessToken && current) {
          token.backendTokens = {
            ...current,
            accessToken: refreshed.accessToken,
            expiresIn: refreshed.expiresIn ?? current.expiresIn,
          };
          token.accessTokenExpires =
            Date.now() + (refreshed.expiresIn ?? 0) * 1000;
        }

        const ws = update?.activeWorkspace;

        if (ws && token.user) {
          token.activeWorkspace = ws;

          const nextId =
            ws === "manager" && token.userAccountId
              ? token.userAccountId
              : (token.employeeId ?? token.user.id);

          token.user = { ...token.user, id: nextId };
        }
      }

      return token;
    },

    async session({ session, token }) {
      // user shape
      if (token.user) session.user = token.user as typeof session.user;

      // custom fields
      session.backendTokens = token.backendTokens;
      session.permissions = token.permissions;
      session.checklist = token.checklist;
      session.activeWorkspace = token.activeWorkspace;
      session.employeeId = token.employeeId ?? null;
      session.userAccountId = token.userAccountId ?? null;
      session.support = token.support ?? null;

      return session;
    },
  },
});

/**
 * v5 replacement for `getServerSession(authOptions)`
 * Usage (Server Component / Route Handler):
 *   const session = await getServerAuthSession()
 */
export const getServerAuthSession = () => auth();
