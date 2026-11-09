"use client";

import React from "react";

import { DetailRow, formatDay } from "@/app/dashboard/performance/_components/detail-row";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import type { BenefitEnrollment } from "@/types/benefits.type";

import OptOutDialog from "./OptOutDialog";

type Props = {
  enrollments: BenefitEnrollment[];
  employeeId: string;
};

export function EnrolledBenefitsSection({ enrollments, employeeId }: Props) {
  return (
    <section aria-labelledby="enrolled-benefits" className="flex flex-col gap-4">
      <h2
        id="enrolled-benefits"
        className="font-display text-lg font-semibold tracking-[-0.01em] text-ink"
      >
        Your benefits
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
        {enrollments.map((plan) => (
          <DashboardCard
            key={plan.id}
            title={plan.planName}
            description={plan.category || undefined}
            action={
              <OptOutDialog
                benefitPlanId={plan.benefitPlanId}
                employeeId={employeeId}
                planName={plan.planName}
              />
            }
          >
            <dl className="flex flex-col">
              <DetailRow label="Monthly cost">
                {formatCurrency(plan.monthlyCost ? Number(plan.monthlyCost) : 0)}
              </DetailRow>
              <DetailRow label="Coverage">{plan.selectedCoverage || "–"}</DetailRow>
              <DetailRow label="Period">
                {formatDay(plan.startDate)} – {formatDay(plan.endDate)}
              </DetailRow>
            </dl>
          </DashboardCard>
        ))}
      </div>
    </section>
  );
}
