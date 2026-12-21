import { CourseFrame } from "@/features/learning/ui/course-frame";

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CourseFrame slug={slug}>{children}</CourseFrame>;
}
