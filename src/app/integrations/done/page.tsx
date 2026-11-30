import { Suspense } from "react";

import { ConnectDone } from "@/features/integrations/ui/connect-done";

export const metadata = { title: "Connected · CentaHR" };

export default function Page() {
  return (
    <Suspense>
      <ConnectDone />
    </Suspense>
  );
}
