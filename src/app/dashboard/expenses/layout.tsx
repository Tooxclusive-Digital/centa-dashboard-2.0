import { PageContainer } from "@/shared/ui/page-container";

/** Expenses pages share the redesigned page frame. */
export default function ExpensesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
