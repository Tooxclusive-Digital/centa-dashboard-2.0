import { PageContainer } from "@/shared/ui/page-container";

/** Time settings share the redesigned page frame. */
export default function TimeLayout({ children }: { children: React.ReactNode }) {
  return <PageContainer>{children}</PageContainer>;
}
