import { ComingSoon } from "@/shared/ui/coming-soon";
import PageHeader from "@/shared/ui/page-header";

export default function Page() {
  return (
    <>
      <PageHeader title="E-signature" />
      <ComingSoon description="Send documents to be signed, and keep the signed copies." />
    </>
  );
}
