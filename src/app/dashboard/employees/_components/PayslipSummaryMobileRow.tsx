"use client";

import { format } from "date-fns";

import { PayslipPdfButton } from "@/features/payroll/core/ui/PayslipPdfButton";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileRow } from "@/shared/ui/mobile-row";
import { formatCurrency } from "@/shared/utils/formatCurrency";

import type { Payslip } from "./PayslipDetails";

function month(raw?: string | null) {
  if (!raw) return "–";
  const d = new Date(`${raw}-01`);
  return isNaN(d.getTime()) ? "–" : format(d, "MMMM yyyy");
}

const money = (value: string) => formatCurrency(parseFloat(value));

export function PayslipSummaryMobileRow({ row }: DataTableMobileRowProps<Payslip>) {
  const p = row.original;

  return (
    <MobileRow
      title={month(p.payroll_date)}
      subtitle={p.paymentStatus}
      trailing={
        <span className="text-[15px] font-semibold tabular-nums text-ink">
          {money(p.net_salary)}
        </span>
      }
      details={[
        { label: "Gross", value: money(p.gross_salary) },
        { label: "Deductions", value: money(p.totalDeduction) },
      ]}
    >
      {p.payslip_pdf_url ? (
        <PayslipPdfButton payslipId={p.payslip_id} variant="link" className="self-start px-0">
          Download PDF
        </PayslipPdfButton>
      ) : null}
    </MobileRow>
  );
}
