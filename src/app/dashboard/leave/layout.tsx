import { PageContainer } from "@/shared/ui/page-container";

/** Leave pages share the redesigned page frame. */
export default function LeaveLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
