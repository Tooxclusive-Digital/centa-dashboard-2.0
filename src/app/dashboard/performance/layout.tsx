import { PageContainer } from "@/shared/ui/page-container";

/** Performance pages share the redesigned page frame. */
export default function PerformanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
