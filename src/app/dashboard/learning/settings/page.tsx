import { openFirstTab } from "@/features/app-shell/server/open-first-tab";
import { LEARNING_SETTINGS } from "@/features/app-shell/config/settings-nav";

export default async function Page() {
  return openFirstTab(LEARNING_SETTINGS);
}
