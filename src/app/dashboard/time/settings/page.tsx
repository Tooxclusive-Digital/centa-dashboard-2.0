import { openFirstTab } from "@/features/app-shell/server/open-first-tab";
import { TIME_SETTINGS } from "@/features/app-shell/config/settings-nav";

export default async function Page() {
  return openFirstTab(TIME_SETTINGS);
}
