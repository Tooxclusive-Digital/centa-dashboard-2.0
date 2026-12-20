import { ChatShell } from "@/features/chat/ui/chat-shell";

/**
 * The portal's frame already pads the page, and on a phone leaves room for
 * its tab bar; the chat fills what's left.
 */
export default function MessagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <ChatShell
      basePath="/ess/messages"
      className="h-[calc(100dvh-12rem)] lg:h-[calc(100dvh-9.5rem)]"
    >
      {children}
    </ChatShell>
  );
}
