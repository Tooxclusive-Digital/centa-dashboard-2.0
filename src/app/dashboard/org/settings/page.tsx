import { openFirstTab } from "@/features/app-shell/server/open-first-tab";
import { ORG_SETTINGS } from "@/features/app-shell/config/settings-nav";

export default async function Page() {
  return openFirstTab(ORG_SETTINGS);
}
