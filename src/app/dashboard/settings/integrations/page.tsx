import { Suspense } from "react";

import { IntegrationsSettings } from "@/features/integrations/ui/integrations-settings";

export default function IntegrationsPage() {
  return (
    <Suspense>
      <IntegrationsSettings />
    </Suspense>
  );
}
