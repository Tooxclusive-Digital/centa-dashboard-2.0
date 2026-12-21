import { NextResponse } from "next/server";

import { settingsAccess } from "@/features/app-shell/config/settings-nav";
import { auth } from "@/lib/auth";

/**
 * Settings pages are for admins and HR, each with its module's permissions
 * (settings-nav.ts). The menus already hide them from everyone else; this
 * turns away a typed, bookmarked or shared address before the page loads.
 * The API still checks every change it is sent.
 */
export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const session = req.auth;

  if (!session?.user) {
    const login = new URL("/login", req.nextUrl);
    login.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(login);
  }

  if (settingsAccess(pathname, session.user.role, session.permissions) === false) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }

  return NextResponse.next();
});

// Every settings address (settings-nav.ts). Next reads this list as written,
// so it can't be built from that file.
export const config = {
  matcher: [
    "/dashboard/settings/:path*",
    "/dashboard/org/settings/:path*",
    "/dashboard/culture/settings/:path*",
    "/dashboard/documents/settings/:path*",
    "/dashboard/recruitment/settings/:path*",
    "/dashboard/performance/settings/:path*",
    "/dashboard/learning/settings/:path*",
    "/dashboard/time/settings/:path*",
    "/dashboard/payroll/settings/:path*",
  ],
};
