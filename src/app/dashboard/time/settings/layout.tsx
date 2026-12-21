import { SettingsFrame } from "@/features/app-shell/ui/settings-frame";
import { TIME_SETTINGS } from "@/features/app-shell/config/settings-nav";

/** Time settings: one page, a tab per part (settings-nav.ts). Admins and HR only. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <SettingsFrame settings={TIME_SETTINGS}>{children}</SettingsFrame>;
}
