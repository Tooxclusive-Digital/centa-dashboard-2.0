import { PageContainer } from "@/shared/ui/page-container";

/** Document pages share the redesigned page frame. */
export default function DocumentsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
