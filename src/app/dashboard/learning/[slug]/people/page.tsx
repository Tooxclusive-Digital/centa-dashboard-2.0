import { CoursePeopleView } from "@/features/learning/ui/course-people-view";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CoursePeopleView slug={slug} />;
}
