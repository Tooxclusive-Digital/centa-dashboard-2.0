"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useReport } from "@/features/reports/hooks/use-report";
import { ReportDownloadButton } from "@/features/reports/ui/report-download-button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

import { leaveBalanceColumns, type LeaveBalanceRow } from "./LeaveBalanceColumns";

export default function LeaveReportClient() {
  const router = useRouter();
  const { data, isPending, refetch } = useReport<{ leaveBalances: LeaveBalanceRow[] }>(
    ["leave-balance-report"],
    "/api/leave-reports/balance-report",
  );
  const [year, setYear] = useState("all");
  const [leaveType, setLeaveType] = useState("all");

  const balances = useMemo(() => data?.leaveBalances ?? [], [data]);
  const years = useMemo(
    () => Array.from(new Set(balances.map((row) => row.year))).sort((a, b) => b - a),
    [balances],
  );
  const leaveTypes = useMemo(
    () => Array.from(new Set(balances.map((row) => row.leaveTypeName))),
    [balances],
  );
  const rows = useMemo(
    () =>
      balances.filter(
        (row) =>
          (year === "all" || String(row.year) === year) &&
          (leaveType === "all" || row.leaveTypeName === leaveType),
      ),
    [balances, year, leaveType],
  );

  const exportParams = new URLSearchParams();
  if (year !== "all") exportParams.append("year", year);
  if (leaveType !== "all") exportParams.append("leaveTypeName", leaveType);

  return (
    <>
      <PageHeader title="Leave balance" description="Entitlement, used and remaining days for every employee.">
        <Select value={year} onValueChange={setYear}>
          <SelectTrigger className="w-[130px]" aria-label="Year">
            <SelectValue placeholder="All years" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All years</SelectItem>
            {years.map((item) => (
              <SelectItem key={item} value={String(item)}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={leaveType} onValueChange={setLeaveType}>
          <SelectTrigger className="w-[180px]" aria-label="Leave type">
            <SelectValue placeholder="All leave types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All leave types</SelectItem>
            {leaveTypes.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <ReportDownloadButton path={`/api/leave-reports/gen-leave-balance-report?${exportParams.toString()}`} />
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[320px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="The balance report didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="-mt-5">
          <DataTable
            columns={leaveBalanceColumns}
            data={rows}
            filterKey="employeeName"
            filterPlaceholder="Search employees"
            onRowClick={(row) => router.push(`/dashboard/employees/${row.employeeId}?tab=leave`)}
          />
        </div>
      )}
    </>
  );
}
