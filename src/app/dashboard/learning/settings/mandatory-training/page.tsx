import { ComingSoon } from "@/shared/ui/coming-soon";
import PageHeader from "@/shared/ui/page-header";

export default function Page() {
  return (
    <>
      <PageHeader title="Mandatory training" />
      <ComingSoon description="Choose the training everyone must finish, and by when." />
    </>
  );
}
