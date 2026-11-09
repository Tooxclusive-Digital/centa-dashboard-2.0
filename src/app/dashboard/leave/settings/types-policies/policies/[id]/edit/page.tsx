"use client";

import { use } from "react";

import { useLeavePolicies } from "@/features/leave/settings/types-policies/hooks/use-leave-policies";
import { LeavePolicyForm } from "@/features/leave/settings/types-policies/ui/LeavePolicyForm";
import { FormPageFallback } from "@/shared/ui/form-page";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isPending, refetch } = useLeavePolicies();
  const policy = data?.find((item) => item.id === id);

  if (!policy) {
    return (
      <FormPageFallback
        backHref="/dashboard/leave/settings/types-policies"
        backLabel="Back to types and policies"
        isPending={isPending}
        message="This leave policy wasn’t found."
        onRetry={() => refetch()}
      />
    );
  }
  return <LeavePolicyForm key={policy.id} policy={policy} />;
}
