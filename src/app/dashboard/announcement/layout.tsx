import { PageContainer } from "@/shared/ui/page-container";

/** Announcement pages share the redesigned page frame. */
export default function AnnouncementLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
