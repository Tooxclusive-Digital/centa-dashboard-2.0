"use client";

import { use } from "react";

import { useBenefitGroups } from "@/features/benefits/hooks/use-benefit-groups";
import { BenefitGroupForm } from "@/features/benefits/ui/BenefitGroupForm";
import { FormPageFallback } from "@/shared/ui/form-page";
import type { BenefitGroup } from "@/types/benefits.type";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { groups, isLoadingGroups, refetchGroups } = useBenefitGroups();
  const group = (groups as BenefitGroup[]).find((item) => item.id === id);

  if (!group) {
    return (
      <FormPageFallback
        backHref="/dashboard/benefits"
        backLabel="Back to benefits"
        isPending={isLoadingGroups}
        message="This benefit group wasn’t found."
        onRetry={() => refetchGroups()}
      />
    );
  }
  return <BenefitGroupForm key={group.id} groupId={group.id} defaultValues={group} />;
}
