"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import { BillingPage, BillingSkeleton } from "@/features/billing/ui/billing-shell";
import { PaidView } from "@/features/billing/ui/paid-view";

/** Paystack sends them back here with ?reference=. */
function Paid() {
  const reference = useSearchParams().get("reference");
  return <BillingPage>{(billing) => <PaidView billing={billing} reference={reference} />}</BillingPage>;
}

export default function Page() {
  return (
    <Suspense fallback={<BillingSkeleton />}>
      <Paid />
    </Suspense>
  );
}
