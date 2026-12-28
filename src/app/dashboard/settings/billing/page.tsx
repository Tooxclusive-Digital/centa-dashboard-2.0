"use client";

import { BillingHome } from "@/features/billing/ui/billing-home";
import { BillingPage } from "@/features/billing/ui/billing-shell";

/** Managers and above see the plan and what's paid; admins pay and change it. */
export default function Page() {
  return <BillingPage>{(billing) => <BillingHome billing={billing} />}</BillingPage>;
}
