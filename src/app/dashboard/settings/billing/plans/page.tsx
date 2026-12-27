"use client";

import { BillingPage } from "@/features/billing/ui/billing-shell";
import { PlansView } from "@/features/billing/ui/plans-view";

export default function Page() {
  return <BillingPage>{(billing) => <PlansView billing={billing} />}</BillingPage>;
}
