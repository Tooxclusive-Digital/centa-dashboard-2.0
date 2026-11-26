import { OffboardingDetailView } from "../_components/OffboardingDetailView";

export default async function OffboardingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OffboardingDetailView id={id} />;
}
