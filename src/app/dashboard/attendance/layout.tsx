import { PageContainer } from "@/shared/ui/page-container";

/** Attendance pages share the redesigned page frame. */
export default function AttendanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageContainer>{children}</PageContainer>;
}
