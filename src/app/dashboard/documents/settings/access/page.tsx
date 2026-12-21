import { ComingSoon } from "@/shared/ui/coming-soon";
import PageHeader from "@/shared/ui/page-header";

export default function Page() {
  return (
    <>
      <PageHeader title="Access" />
      <ComingSoon description="Decide who can see and manage each folder." />
    </>
  );
}
