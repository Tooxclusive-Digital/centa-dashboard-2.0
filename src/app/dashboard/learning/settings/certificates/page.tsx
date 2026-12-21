import { ComingSoon } from "@/shared/ui/coming-soon";
import PageHeader from "@/shared/ui/page-header";

export default function Page() {
  return (
    <>
      <PageHeader title="Certificates" />
      <ComingSoon description="Keep track of certificates and when they expire." />
    </>
  );
}
