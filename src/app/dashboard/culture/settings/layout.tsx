import { SettingsFrame } from "@/features/app-shell/ui/settings-frame";
import { CULTURE_SETTINGS } from "@/features/app-shell/config/settings-nav";

/** Culture settings: one page, a tab per part (settings-nav.ts). Admins and HR only. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <SettingsFrame settings={CULTURE_SETTINGS}>{children}</SettingsFrame>;
}
