"use client";

import React from "react";

import { Skeleton } from "@/shared/ui/dashboard-card";
import EmptyState from "@/shared/ui/empty-state";
import { GiftIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { SectionCard } from "@/shared/ui/page-container";
import PageHeader from "@/shared/ui/page-header";

import { useBenefitEnrollments } from "../hooks/use-benefit-enrollments";
import { useBenefitPlans } from "../hooks/use-benefit-plans";
import BenefitCategoryGrid from "./BenefitCategoryGrid";
import { EnrolledBenefitsSection } from "./EnrolledBenefitsSection";

export const EssBenefitClient = () => {
  const { plans, isLoadingBenefits, isErrorBenefits } = useBenefitPlans();
  const { employeeId, enrollments, isLoadingEnrollments } = useBenefitEnrollments();

  return (
    <>
      <PageHeader title="Benefits" description="Explore and manage your benefit plans." />

      {isLoadingBenefits || isLoadingEnrollments ? (
        <Skeleton className="h-[280px] rounded-[20px]" />
      ) : isErrorBenefits ? (
        <LoadError message="Benefit plans didn’t load." onRetry={() => window.location.reload()} />
      ) : (
        <>
          {employeeId && enrollments.length > 0 ? (
            <EnrolledBenefitsSection enrollments={enrollments} employeeId={employeeId} />
          ) : null}

          {plans.length === 0 ? (
            <SectionCard>
              <EmptyState
                title="No benefits available"
                description="There are no benefit plans to choose from at the moment."
                icon={<GiftIcon className="size-14" />}
              />
            </SectionCard>
          ) : (
            <section aria-labelledby="benefit-categories" className="flex flex-col gap-4">
              <h2
                id="benefit-categories"
                className="font-display text-lg font-semibold tracking-[-0.01em] text-ink"
              >
                Available benefits
              </h2>
              <BenefitCategoryGrid plans={plans} />
            </section>
          )}
        </>
      )}
    </>
  );
};
