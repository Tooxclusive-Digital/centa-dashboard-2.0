"use client";

import { ClientGuard } from "@/lib/guard/ClientGuard";
import PageHeader from "@/shared/ui/page-header";

import AllowanceSettings from "./_components/allowances/AllowanceSettings";
import ProrationSettings from "./_components/proration/ProrationSettings";
import { RemittanceSettings } from "./_components/statutory-deductions/RemittanceSettings";
import ThirteenthMonthSettings from "./_components/thirtenthMonth/ThirteenthMonthSettings";
import WorkflowApprovalSettings from "./_components/workflow/WorkflowApprovalSettings";

export default function PayrollSettingsPage() {
  return (
    <ClientGuard need={["dashboard.login", "payroll.run.calculate"]} onMissing="/dashboard">
      <PageHeader
        title="General settings"
        description="Deductions, salary structure, approvals and extras. Changes save automatically."
      />
      <RemittanceSettings />
      <AllowanceSettings />
      <WorkflowApprovalSettings />
      <ProrationSettings />
      <ThirteenthMonthSettings />
    </ClientGuard>
  );
}
