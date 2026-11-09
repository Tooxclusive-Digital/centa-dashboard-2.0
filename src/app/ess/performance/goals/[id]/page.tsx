import { TaskDetailView } from "@/app/dashboard/performance/goals/_components/detail/task-detail-view";

export default async function GoalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TaskDetailView id={id} selfService />;
}
