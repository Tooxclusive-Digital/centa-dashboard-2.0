import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

import { visibleSettings, type ModuleSettings } from "../config/settings-nav";

/**
 * A settings page's own address (/dashboard/org/settings) opens the first
 * tab this person may open, or the dashboard if they may open none.
 */
export async function openFirstTab(settings: ModuleSettings): Promise<never> {
  const session = await auth();
  const visible = visibleSettings(settings, session?.user?.role, session?.permissions);
  redirect(visible?.tabs[0]?.href ?? "/dashboard");
}
