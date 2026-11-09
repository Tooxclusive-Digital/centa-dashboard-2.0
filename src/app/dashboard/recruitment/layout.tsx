import { PageContainer } from "@/shared/ui/page-container";

/** Recruitment pages share the redesigned page frame. */
export default function RecruitmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
