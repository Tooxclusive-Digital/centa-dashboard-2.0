"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { isCycle } from "@/features/billing/format";
import { BillingPage, BillingSkeleton } from "@/features/billing/ui/billing-shell";
import { CheckoutView } from "@/features/billing/ui/checkout-view";

/** ?plan= and &cycle= for a plan, or ?renew=1 for the bill they have. &with=card or transfer. */
function Checkout() {
  const params = useSearchParams();
  const cycle = params.get("cycle");
  const method = params.get("with");
  const planKey = params.get("plan");
  return (
    <BillingPage>
      {(billing) => (
        <CheckoutView
          billing={billing}
          renew={params.get("renew") === "1" || !planKey}
          planKey={planKey}
          cycle={isCycle(cycle) ? cycle : "monthly"}
          method={method === "card" || method === "transfer" ? method : null}
        />
      )}
    </BillingPage>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<BillingSkeleton />}>
      <Checkout />
    </Suspense>
  );
}
