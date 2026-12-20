"use client";

import { format } from "date-fns";

import { Button } from "@/shared/ui/button";
import PageHeader from "@/shared/ui/page-header";
import { StatTile } from "@/shared/ui/stat-tile";
import { StatusBadge } from "@/shared/ui/status-badge";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import type { PayRunDetails } from "@/types/payRunDetails";

import { FinalPayRunTable } from "@/app/dashboard/payroll/_components/FinalPayrunTable";

export default function Approval({ payslip }: { payslip: PayRunDetails }) {
  const updatePaymentStatus = useUpdateMutation({
    endpoint: `/api/payroll/approve-payroll/${payslip.payrollRunId}`,
    successMessage: "Pay run marked as paid",
    refetchKey: "payRun",
  });

  const first = payslip.employees[0];
  const canMarkPaid = first?.paymentStatus === "in-progress" && first?.approvalStatus === "completed";

  const tiles = [
    { label: "Total cost", value: payslip.totalCostOfPayroll },
    { label: "Pension", value: payslip.totalPensionContribution },
    { label: "PAYE", value: payslip.totalPAYE },
    { label: "NHF", value: payslip.totalNHFContribution },
  ];

  return (
    <>
      <PageHeader
        title="Pay run"
        description={first?.payrollDate ? `Pay date ${format(new Date(first.payrollDate), "d MMMM yyyy")}` : undefined}
      >
        {first?.paymentStatus === "paid" ? <StatusBadge status="paid" /> : null}
        {canMarkPaid ? (
          <Button onClick={() => updatePaymentStatus({ status: "paid" })}>Mark as paid</Button>
        ) : null}
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
        {tiles.map((tile) => (
          <StatTile key={tile.label} label={tile.label} value={formatCurrency(Number(tile.value))} />
        ))}
      </div>

      <FinalPayRunTable data={payslip.employees} />
    </>
  );
}
