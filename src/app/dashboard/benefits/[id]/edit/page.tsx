"use client";

import { use } from "react";

import { useBenefitPlans } from "@/features/benefits/hooks/use-benefit-plans";
import { BenefitPlanForm } from "@/features/benefits/ui/BenefitPlanForm";
import { FormPageFallback } from "@/shared/ui/form-page";
import type { BenefitPlan } from "@/types/benefits.type";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { plans, isLoadingBenefits, refetchBenefits } = useBenefitPlans();
  const plan = (plans as BenefitPlan[]).find((item) => item.id === id);

  if (!plan) {
    return (
      <FormPageFallback
        backHref="/dashboard/benefits"
        backLabel="Back to benefits"
        isPending={isLoadingBenefits}
        message="This benefit plan wasn’t found."
        onRetry={() => refetchBenefits()}
      />
    );
  }
  return <BenefitPlanForm key={plan.id} plan={plan} />;
}
