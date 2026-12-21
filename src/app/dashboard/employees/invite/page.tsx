import { AddEmployeeForm } from "@/features/employees/add/ui/add-employee-form";

/** `?onboarding=1`: from the Onboarding page, so onboarding tasks start switched on. */
export default async function Page({ searchParams }: { searchParams: Promise<{ onboarding?: string }> }) {
  const { onboarding } = await searchParams;
  return <AddEmployeeForm withTasks={onboarding === "1"} />;
}
