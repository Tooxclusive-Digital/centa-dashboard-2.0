import { ConversationView } from "@/features/chat/ui/conversation-view";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ConversationView key={id} id={id} basePath="/dashboard/messages" />;
}
