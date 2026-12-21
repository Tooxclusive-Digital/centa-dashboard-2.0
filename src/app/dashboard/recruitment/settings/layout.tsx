import { SettingsFrame } from "@/features/app-shell/ui/settings-frame";
import { HIRING_SETTINGS } from "@/features/app-shell/config/settings-nav";

/** Hiring settings: one page, a tab per part (settings-nav.ts). Admins and HR only. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <SettingsFrame settings={HIRING_SETTINGS}>{children}</SettingsFrame>;
}
