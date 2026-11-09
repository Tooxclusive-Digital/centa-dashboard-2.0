import { NextResponse } from "next/server";
import { OpenAI } from "openai";

import { auth } from "@/lib/auth";

/** Server-only. Never give this a NEXT_PUBLIC_ name: those ship to the browser. */
const apiKey = () => process.env.OPENAI_API_KEY;

let client: OpenAI | null = null;

export function openai() {
  return (client ??= new OpenAI({ apiKey: apiKey() }));
}

/** The response to send when the request can't go ahead, or null to carry on. */
export async function rejectIfSignedOut() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Sign in to use Centa AI." }, { status: 401 });
  if (!apiKey()) {
    console.error("Centa AI: OPENAI_API_KEY is not set");
    return NextResponse.json({ error: "Centa AI isn’t set up yet." }, { status: 503 });
  }
  return null;
}
