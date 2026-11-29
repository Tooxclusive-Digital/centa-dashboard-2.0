import { NextRequest, NextResponse } from "next/server";

import { serverBackendUrl, visitorHeaders } from "@/lib/backend-url";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { email, password } = body;

  try {
    const loginRes = await fetch(
      `${serverBackendUrl()}/api/auth/login`,
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
        headers: { "Content-Type": "application/json", ...visitorHeaders(req) },
      },
    );

    const payload = await loginRes.json();

    // Pass through any error from the backend using its status code
    if (!loginRes.ok) {
      return NextResponse.json(
        { error: payload.message ?? "Something went wrong" },
        { status: loginRes.status },
      );
    }

    if (payload.status === "verification_required") {
      return NextResponse.json(
        {
          requiresVerification: true,
          tempToken: payload.tempToken,
        },
        { status: 200 },
      );
    }

    if (!payload.user || !payload.backendTokens) {
      return NextResponse.json(
        { error: "Invalid response from backend" },
        { status: 400 },
      );
    }

    return NextResponse.json(payload, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
