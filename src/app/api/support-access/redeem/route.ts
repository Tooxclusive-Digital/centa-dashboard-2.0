import { NextRequest, NextResponse } from "next/server";

import { serverBackendUrl, visitorHeaders } from "@/lib/backend-url";

/**
 * Swaps a CentaHR support handoff code for a session, on the server.
 *
 * The backend's answer carries a live token for the company's account;
 * handling it here keeps it out of the browser until NextAuth has put it in
 * an httpOnly cookie. The code is single-use and dies in 60 seconds.
 */
export async function POST(req: NextRequest) {
  const { code } = (await req.json().catch(() => ({}))) as { code?: unknown };
  if (!code || typeof code !== "string") {
    return NextResponse.json({ message: "This link is missing its code." }, { status: 400 });
  }

  try {
    const res = await fetch(`${serverBackendUrl()}/api/support-access/redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...visitorHeaders(req) },
      body: JSON.stringify({ code }),
      cache: "no-store",
    });
    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      return NextResponse.json(
        { message: payload?.error?.message ?? payload?.message ?? "This link is no longer valid." },
        { status: res.status },
      );
    }
    const data = payload?.data ?? payload;
    if (!data?.backendTokens?.accessToken || !data?.user || !data?.support) {
      return NextResponse.json({ message: "Unexpected answer from the server." }, { status: 502 });
    }
    return NextResponse.json({
      user: data.user,
      backendTokens: data.backendTokens,
      permissions: data.permissions ?? [],
      checklist: data.checklist ?? null,
      support: data.support,
    });
  } catch {
    return NextResponse.json({ message: "Couldn't start the session." }, { status: 500 });
  }
}
