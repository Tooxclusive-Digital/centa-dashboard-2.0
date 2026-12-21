import { CourseRulesView } from "@/features/learning/ui/course-rules-view";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CourseRulesView slug={slug} />;
}
