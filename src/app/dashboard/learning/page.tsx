import { ComingSoon } from "@/shared/ui/coming-soon";
import PageHeader from "@/shared/ui/page-header";

export default function Page() {
  return (
    <>
      <PageHeader title="Learn" />
      <ComingSoon description="Courses, mandatory training and certificates, all in one place." />
    </>
  );
}
