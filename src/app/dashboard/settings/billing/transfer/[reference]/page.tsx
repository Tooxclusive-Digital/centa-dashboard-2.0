"use client";

import { useParams } from "next/navigation";

import { BillingPage } from "@/features/billing/ui/billing-shell";
import { TransferView } from "@/features/billing/ui/transfer-view";

export default function Page() {
  const { reference } = useParams<{ reference: string }>();
  return (
    <BillingPage>
      {(billing) => <TransferView billing={billing} reference={decodeURIComponent(reference)} />}
    </BillingPage>
  );
}
