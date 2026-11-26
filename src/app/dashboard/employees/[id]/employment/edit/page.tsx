"use client";

import { use, useMemo } from "react";

import { useReport } from "@/features/reports/hooks/use-report";
import { FormPageFallback } from "@/shared/ui/form-page";

import { EmploymentDetailsForm, type EmploymentFormValues } from "../../../_components/EmploymentDetailsForm";
import type { EmploymentDetails } from "../../../_components/jobs/EmploymentDetailsCard";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isPending, refetch } = useReport<{ data: { core: EmploymentDetails } }>(
    ["employee", id, "employment-edit"],
    `/api/employees/${id}/full?sections=core`,
  );
  const core = data?.data?.core;

  const employee = useMemo(
    () =>
      core
        ? {
            employeeNumber: core.employeeNumber,
            employmentStatus: core.employmentStatus as EmploymentFormValues["employmentStatus"],
            employmentStartDate: core.effectiveDate?.slice(0, 10) ?? "",
            confirmed: Boolean(core.confirmed),
            departmentId: core.departmentId ?? "",
            jobRoleId: core.jobRoleId ?? "",
            companyRoleId: core.companyRoleId ?? "",
            costCenterId: core.costCenterId ?? null,
            locationId: core.locationId ?? "",
            payGroupId: core.payGroupId ?? "",
          }
        : undefined,
    [core],
  );

  if (!employee) {
    return (
      <FormPageFallback
        backHref={`/dashboard/employees/${id}?tab=job`}
        backLabel="Back to employee"
        isPending={isPending}
        message="These employment details didn’t load."
        onRetry={() => refetch()}
      />
    );
  }
  return <EmploymentDetailsForm employeeId={id} employee={employee} />;
}
