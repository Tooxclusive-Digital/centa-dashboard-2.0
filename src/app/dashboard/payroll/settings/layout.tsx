import { SettingsFrame } from "@/features/app-shell/ui/settings-frame";
import { PAY_SETTINGS } from "@/features/app-shell/config/settings-nav";

/** Pay settings: one page, a tab per part (settings-nav.ts). Admins and HR only. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <SettingsFrame settings={PAY_SETTINGS}>{children}</SettingsFrame>;
}
