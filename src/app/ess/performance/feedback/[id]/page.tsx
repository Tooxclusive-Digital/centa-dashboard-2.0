import { FeedbackDetailPage } from "@/app/dashboard/performance/feedback/_components/feedback-detail";

export default async function FeedbackPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FeedbackDetailPage id={id} selfService />;
}
