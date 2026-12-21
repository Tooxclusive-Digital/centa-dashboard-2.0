import { ClientGuard } from "@/lib/guard/ClientGuard";
import { PageContainer } from "@/shared/ui/page-container";

/** Running Learn needs its permission; without it you land on your own courses. */
export default function LearningLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageContainer>
      <ClientGuard need={["dashboard.login", "learning.manage"]} onMissing="/ess/learning">
        {children}
      </ClientGuard>
    </PageContainer>
  );
}
