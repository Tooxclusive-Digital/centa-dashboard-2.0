import { ClientGuard } from "@/lib/guard/ClientGuard";

import { BillingPlanView } from "./BillingPlanView";

/** Managers and above see the plan and billing; admins edit the details. */
export default function BillingPage() {
  return (
    <ClientGuard need={["dashboard.login", "billing.read"]} onMissing="/dashboard">
      <BillingPlanView />
    </ClientGuard>
  );
}
