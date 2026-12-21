import { PageContainer } from "@/shared/ui/page-container";

/** People's organisation pages (structure, org chart, settings) share the redesigned page frame. */
export default function OrgLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
