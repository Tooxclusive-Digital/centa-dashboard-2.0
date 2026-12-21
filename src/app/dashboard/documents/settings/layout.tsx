import { SettingsFrame } from "@/features/app-shell/ui/settings-frame";
import { DOCUMENTS_SETTINGS } from "@/features/app-shell/config/settings-nav";

/** Docs settings: one page, a tab per part (settings-nav.ts). Admins and HR only. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <SettingsFrame settings={DOCUMENTS_SETTINGS}>{children}</SettingsFrame>;
}
