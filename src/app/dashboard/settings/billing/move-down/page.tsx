"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { isCycle } from "@/features/billing/format";
import { BillingPage, BillingSkeleton } from "@/features/billing/ui/billing-shell";
import { MoveDownView } from "@/features/billing/ui/move-down-view";

/** ?plan= and &cycle=, from the plans page. */
function MoveDown() {
  const params = useSearchParams();
  const cycle = params.get("cycle");
  return (
    <BillingPage>
      {(billing) => (
        <MoveDownView
          billing={billing}
          planKey={params.get("plan")}
          cycle={isCycle(cycle) ? cycle : (billing.billingCycle ?? "monthly")}
        />
      )}
    </BillingPage>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<BillingSkeleton />}>
      <MoveDown />
    </Suspense>
  );
}
