import { Suspense } from "react";

import { AccessStepPage } from "@/features/integrations/salescenta/ui/access-step-page";

export default function SalesCentaAccessPage() {
  return (
    <Suspense>
      <AccessStepPage />
    </Suspense>
  );
}
