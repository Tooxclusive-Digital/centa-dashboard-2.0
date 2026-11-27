"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format, parse } from "date-fns";

import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { ExportMenu } from "@/shared/ui/export-menu";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

import { LoanRepaymentColumns, type LoanRepaymentSummary } from "./_components/LoanRepaymentColumns";

const monthOf = (value: string | null) => (value ? format(new Date(value), "yyyy-MM") : null);

export default function LoanRepaymentReport() {
  const router = useRouter();
  const [selectedMonth, setSelectedMonth] = useState("all");
  const { data, isPending, refetch } = useReport<LoanRepaymentSummary[]>(
    ["loan-repayment-report"],
    "/api/payroll-report/repayment",
  );

  const months = useMemo(() => {
    const unique = new Set((data ?? []).map((row) => monthOf(row.lastRepayment)).filter(Boolean));
    return (Array.from(unique) as string[]).sort((a, b) => b.localeCompare(a));
  }, [data]);

  const rows = useMemo(
    () =>
      selectedMonth === "all"
        ? (data ?? [])
        : (data ?? []).filter((row) => monthOf(row.lastRepayment) === selectedMonth),
    [data, selectedMonth],
  );

  return (
    <>
      <PageHeader title="Loan repayments" description="What each employee has repaid so far.">
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-[180px]" aria-label="Repayment month">
            <SelectValue placeholder="All months" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All months</SelectItem>
            {months.map((month) => (
              <SelectItem key={month} value={month}>
                {format(parse(month, "yyyy-MM", new Date()), "MMMM yyyy")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <ExportMenu exportPath="/api/payroll-report/gen-loan-repayment" query={{ month: selectedMonth }} />
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[320px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Loan repayments didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="-mt-5">
          <DataTable
            columns={LoanRepaymentColumns}
            data={rows}
            filterKey="employeeName"
            filterPlaceholder="Search employees"
            onRowClick={(row) => router.push(`/dashboard/employees/${row.employeeId}?tab=payroll`)}
          />
        </div>
      )}
    </>
  );
}
