import { TaskFormPage } from "@/app/dashboard/performance/goals/_components/task-form";

export default async function EditTaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TaskFormPage id={id} selfService />;
}
