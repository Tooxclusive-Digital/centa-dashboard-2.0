import { MyLessonView } from "@/features/learning/ui/my-lesson-view";

export default async function Page({ params }: { params: Promise<{ slug: string; code: string }> }) {
  const { slug, code } = await params;
  // A new lesson starts from its first slide.
  return <MyLessonView key={`${slug}/${code}`} slug={slug} code={code} />;
}
