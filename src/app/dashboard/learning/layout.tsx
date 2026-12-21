import { PageContainer } from "@/shared/ui/page-container";

/** Learning pages share the redesigned page frame. */
export default function LearningLayout({ children }: { children: React.ReactNode }) {
  return <PageContainer>{children}</PageContainer>;
}
