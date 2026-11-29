import { redirect } from "next/navigation";

import { SupportAccessEnter } from "@/features/support-access/ui/support-access-enter";

/**
 * Where CentaHR support lands when starting a session from the support
 * app. The URL carries a one-time code, never the token.
 */
export default async function Page({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  if (!code) redirect("/login");
  return <SupportAccessEnter code={code} />;
}
