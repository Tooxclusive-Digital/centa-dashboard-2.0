import { PageContainer } from "@/shared/ui/page-container";

/** Payroll pages share the redesigned page frame. */
export default function PayrollLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
