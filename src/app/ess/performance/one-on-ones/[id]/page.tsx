import { OneOnOneDetail } from "@/features/one-on-ones/ui/one-on-one-detail";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OneOnOneDetail id={id} selfService />;
}
