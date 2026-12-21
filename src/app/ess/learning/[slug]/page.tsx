import { MyCourseView } from "@/features/learning/ui/my-course-view";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <MyCourseView slug={slug} />;
}
