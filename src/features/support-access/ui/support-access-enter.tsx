"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, signOut } from "next-auth/react";

/** Swaps the code for a session and signs in as the company's account. */
export function SupportAccessEnter({ code }: { code: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const ran = useRef(false);

  useEffect(() => {
    // The code works once; React's dev double-run would spend it twice.
    if (ran.current) return;
    ran.current = true;

    (async () => {
      try {
        const res = await fetch("/api/support-access/redeem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(body?.message ?? "This link is no longer valid.");
          return;
        }
        // Whoever was signed in on this browser first isn't carried over.
        await signOut({ redirect: false });
        const signedIn = await signIn("credentials", {
          redirect: false,
          user: JSON.stringify(body.user),
          backendTokens: JSON.stringify(body.backendTokens),
          // As the normal sign-in sends them, so the session reads the same.
          permissions: JSON.stringify(body.permissions ?? null),
          checklist: JSON.stringify(body.checklist ?? null),
          support: JSON.stringify(body.support),
        });
        if (signedIn?.error) {
          setError("Couldn't start the session.");
          return;
        }
        router.replace("/dashboard");
      } catch {
        setError("Couldn't start the session.");
      }
    })();
  }, [code, router]);

  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <div className="max-w-sm text-center">
        {error ? (
          <>
            <h1 className="text-lg font-semibold text-ink">Can’t start the support session</h1>
            <p className="mt-2 text-sm text-ink-2">{error}</p>
            <p className="mt-2 text-sm text-ink-3">Start a new session from Support access in the support app.</p>
          </>
        ) : (
          <p className="text-sm text-ink-2">Starting the support session…</p>
        )}
      </div>
    </main>
  );
}
