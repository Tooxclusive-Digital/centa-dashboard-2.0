import { PageContainer } from "@/shared/ui/page-container";

/** Staff › company structure pages share the redesigned page frame. */
export default function CompanyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
