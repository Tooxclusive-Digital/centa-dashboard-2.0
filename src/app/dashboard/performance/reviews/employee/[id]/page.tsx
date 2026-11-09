import { ReviewDetailView } from "../../_components/detail/review-detail-view";

export default async function ReviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReviewDetailView id={id} />;
}
