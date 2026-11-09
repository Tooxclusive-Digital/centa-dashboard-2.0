import { PageContainer } from "@/shared/ui/page-container";

/** Benefits pages share the redesigned page frame. */
export default function BenefitsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
