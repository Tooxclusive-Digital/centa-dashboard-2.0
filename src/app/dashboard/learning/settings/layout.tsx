import { SettingsFrame } from "@/features/app-shell/ui/settings-frame";
import { LEARNING_SETTINGS } from "@/features/app-shell/config/settings-nav";

/** Learn settings: one page, a tab per part (settings-nav.ts). Admins and HR only. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <SettingsFrame settings={LEARNING_SETTINGS}>{children}</SettingsFrame>;
}
