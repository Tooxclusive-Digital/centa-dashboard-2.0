import { SettingsFrame } from "@/features/app-shell/ui/settings-frame";
import { ORG_SETTINGS } from "@/features/app-shell/config/settings-nav";

/** People settings: one page, a tab per part (settings-nav.ts). Admins and HR only. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <SettingsFrame settings={ORG_SETTINGS}>{children}</SettingsFrame>;
}
