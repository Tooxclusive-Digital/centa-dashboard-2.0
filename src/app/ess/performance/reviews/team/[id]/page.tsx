import { ReviewDetailView } from "@/app/dashboard/performance/reviews/_components/detail/review-detail-view";

/** The manager's side of a review, for line managers who work in the portal. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReviewDetailView id={id} selfService />;
}
