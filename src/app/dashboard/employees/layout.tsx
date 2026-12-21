import { PageContainer } from "@/shared/ui/page-container";

/** People's staff pages share the redesigned page frame. */
export default function EmployeesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
