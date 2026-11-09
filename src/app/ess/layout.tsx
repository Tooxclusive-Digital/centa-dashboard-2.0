"use client";

import { ReactNode, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import { EssShell } from "@/features/ess-layout/ui/ess-shell";
import { AuthProvider } from "@/shared/context/AuthContext";
import Loading from "@/shared/ui/loading";

export default function Layout({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!session && status !== "loading") {
      router.replace("/login");
    } else if (session && session.user.employmentStatus === "onboarding") {
      router.replace("/login");
    }
  }, [session, status, router]);

  if (status === "loading") return <Loading />;
  if (!session) return null;

  return (
    <AuthProvider>
      <EssShell>{children}</EssShell>
    </AuthProvider>
  );
}
