import { ChatShell } from "@/features/chat/ui/chat-shell";
import { PageContainer } from "@/shared/ui/page-container";

/** Messages fill the window below the top bar; the chat scrolls, not the page. */
export default function MessagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageContainer className="pb-5 sm:pb-6">
      <ChatShell basePath="/dashboard/messages" className="h-[calc(100dvh-6.25rem)]">
        {children}
      </ChatShell>
    </PageContainer>
  );
}
