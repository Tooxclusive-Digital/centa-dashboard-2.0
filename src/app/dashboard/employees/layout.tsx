import { PageContainer } from "@/shared/ui/page-container";

/** Staff › people pages share the redesigned page frame. */
export default function EmployeesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
