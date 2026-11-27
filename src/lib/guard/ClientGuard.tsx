"use client";
import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import Loading from "../../shared/ui/loading";

export function ClientGuard({
  need,
  onMissing = "/ess",
  children,
  loading = <Loading />,
}: {
  need: readonly string[];
  onMissing?: string;
  children: React.ReactNode;
  loading?: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const perms = (session?.permissions ?? []) as string[];
  const ok = need.every((p) => perms.includes(p));

  // Where to send someone who can't see the page, or null when they can.
  const redirectTo =
    status === "loading"
      ? null
      : !session
        ? `/login?callbackUrl=${encodeURIComponent(pathname)}`
        : !ok
          ? onMissing
          : null;

  // Redirect after rendering: navigating during render updates the router
  // while another component is still rendering, which React refuses.
  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);

  if (status === "loading") return loading;
  if (redirectTo) return null;
  return <>{children}</>;
}
