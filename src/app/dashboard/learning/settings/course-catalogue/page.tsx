import { ComingSoon } from "@/shared/ui/coming-soon";
import PageHeader from "@/shared/ui/page-header";

export default function Page() {
  return (
    <>
      <PageHeader title="Course catalogue" />
      <ComingSoon description="Add the courses people can take." />
    </>
  );
}
