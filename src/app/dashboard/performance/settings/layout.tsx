import { SettingsFrame } from "@/features/app-shell/ui/settings-frame";
import { PERFORMANCE_SETTINGS } from "@/features/app-shell/config/settings-nav";

/** Growth settings (performance): one page, a tab per part (settings-nav.ts). Admins and HR only. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <SettingsFrame settings={PERFORMANCE_SETTINGS}>{children}</SettingsFrame>;
}
