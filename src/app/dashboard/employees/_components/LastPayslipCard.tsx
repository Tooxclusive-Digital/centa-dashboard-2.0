import React from "react";
import { Button } from "@/shared/ui/button";
import { FaDownload } from "react-icons/fa";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import Link from "next/link";
import { Badge } from "@/shared/ui/badge";

interface PayslipEntry {
  payroll_date: string;
  gross_salary: string;
  net_salary: string;
  totalDeduction: string;
  basic: string;
  housing: string;
  transport: string;
  /** Empty until the run is marked as paid and the PDF is made. */
  payslip_pdf_url: string | null;
  paymentStatus: string;
}

interface Props {
  lastPayslip: PayslipEntry;
}

export default function LastPayslipCard({ lastPayslip }: Props) {
  if (!lastPayslip) {
    return (
      <div className="mt-10 h-full max-w-xl rounded-[20px] border border-line-soft bg-white p-5 text-center">
        <h2 className="mb-2 font-display text-lg font-semibold tracking-[-0.01em] text-ink">Latest Payslip</h2>
        <p className="text-ink-3">No payslip data available.</p>
      </div>
    );
  }
  const {
    payroll_date,
    gross_salary,
    net_salary,
    totalDeduction,
    basic,
    housing,
    transport,
    payslip_pdf_url,
    paymentStatus,
  } = lastPayslip;

  const formattedMonth = new Date(payroll_date + "-01").toLocaleDateString(
    "en-US",
    {
      year: "numeric",
      month: "long",
    },
  );

  const others =
    parseFloat(gross_salary) -
    parseFloat(basic) -
    parseFloat(housing) -
    parseFloat(transport);

  return (
    <div className="mt-10 h-full max-w-xl rounded-[20px] border border-line-soft bg-white p-5">
      <div className="flex justify-between items-center gap-4 mb-4">
        <div>
          <h2 className="mb-4 font-display text-lg font-semibold tracking-[-0.01em] text-ink">
            Latest Payslip - {formattedMonth}
          </h2>
          <Badge
            variant={paymentStatus === "paid" ? "approved" : "pending"}
            className="mt-1"
          >
            {paymentStatus.charAt(0).toUpperCase() + paymentStatus.slice(1)}
          </Badge>
        </div>
        {payslip_pdf_url ? (
          <Link
            href={payslip_pdf_url}
            target="_blank"
            rel="noopener noreferrer"
            download
          >
            <Button variant="outline" className="gap-2">
              <FaDownload className="w-4 h-4" />
              PDF
            </Button>
          </Link>
        ) : (
          <p className="max-w-[200px] text-right text-sm text-ink-3">
            {paymentStatus === "paid"
              ? "The PDF isn’t ready yet. Refresh the page in a minute."
              : "The PDF will be here once this pay is marked as paid."}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-y-2 text-md">
        <div className="font-medium">Net Salary:</div>
        <div>{formatCurrency(parseFloat(net_salary))}</div>

        <div className="font-medium">Gross Salary:</div>
        <div>{formatCurrency(parseFloat(gross_salary))}</div>

        <div className="font-medium">Total Deduction:</div>
        <div>{formatCurrency(parseFloat(totalDeduction))}</div>

        <div className="font-medium">Basic:</div>
        <div>{formatCurrency(parseFloat(basic))}</div>

        <div className="font-medium">Housing:</div>
        <div>{formatCurrency(parseFloat(housing))}</div>

        <div className="font-medium">Transport:</div>
        <div>{formatCurrency(parseFloat(transport))}</div>

        <div className="font-medium">Others:</div>
        <div>{formatCurrency(others)}</div>
      </div>
    </div>
  );
}
