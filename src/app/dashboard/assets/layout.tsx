import { PageContainer } from "@/shared/ui/page-container";

/** Assets pages share the redesigned page frame. */
export default function AssetsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
