import { Suspense } from "react";

import { ReportsHub } from "@/features/reports/ui/reports-hub";

export default function ReportsPage() {
  // The hub reads ?area= from the address.
  return (
    <Suspense>
      <ReportsHub />
    </Suspense>
  );
}
