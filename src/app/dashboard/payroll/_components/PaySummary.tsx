"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { format, isValid } from "date-fns";
import { useSession } from "next-auth/react";

import { DetailRow } from "@/app/dashboard/performance/_components/detail-row";
import { HeroFigure } from "@/features/attendance/core/ui/day-hero";
import { cn } from "@/lib/utils";
import { useToast } from "@/shared/hooks/use-toast";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { BrandRing } from "@/shared/ui/brand-ring";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";
import { ArrowDownIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { PANEL_LINK_CLASS, PANEL_CLASS } from "@/shared/ui/panel-meter";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { EmployeeDetail } from "@/types/payRunDetails";

function change(value: number, isCount = false) {
  if (value === 0) return "No change";
  const amount = isCount ? Math.abs(value) : formatCurrency(Math.abs(value));
  return `${value > 0 ? "+" : "−"}${amount}`;
}

const PaySummary = ({ payrollSummary }: { payrollSummary: EmployeeDetail[] }) => {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { toast } = useToast();
  const [downloading, setDownloading] = React.useState(false);

  const download = async (reportFormat: "bank" | "internal") => {
    setDownloading(true);
    try {
      const res = await axios.get(
        `/api/payroll-report/payment-advice/${payrollSummary[0].payrollRunId}?format=${reportFormat}`,
      );
      const url = res.data?.data?.url?.url;
      if (url) {
        window.open(url, "_blank");
      } else {
        toast({ variant: "destructive", title: "Couldn’t get the download link" });
      }
    } catch {
      toast({ variant: "destructive", title: "Download failed", description: "Please try again." });
    } finally {
      setDownloading(false);
    }
  };

  const { data, isPending, refetch } = useQuery({
    queryKey: ["variance"],
    enabled: Boolean(session?.backendTokens?.accessToken),
    queryFn: async () => {
      const res = await axios.get("/api/payroll-report/company-payroll-variance");
      return res.data.data;
    },
  });

  if (!payrollSummary?.length) return <EmptyNote>No payroll summary available.</EmptyNote>;
  if (isPending) return <Skeleton className="h-[260px] rounded-[20px]" />;
  if (!data?.current) {
    return <LoadError message="This pay run’s totals didn’t load." onRetry={() => refetch()} />;
  }

  const { current, variance } = data;
  const paidOn = new Date(current.payroll_date);

  return (
    <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12">
      <section aria-label="Payment summary" className={cn(PANEL_CLASS, "gap-7 xl:col-span-8")}>
        <BrandRing className="-bottom-[170px] -right-24 size-80 max-md:hidden" />

        <div className="relative flex flex-col gap-2">
          <span className="text-sm font-medium text-panel-ink">
            Paying {current.employee_count}{" "}
            {Number(current.employee_count) === 1 ? "employee" : "employees"}
            {isValid(paidOn) ? ` for ${format(paidOn, "MMMM yyyy")}` : ""}
          </span>
          <span className="font-display text-[36px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-cream sm:text-[48px]">
            {formatCurrency(current.totalPayrollCost)}
          </span>
          <span className="text-[15px] text-panel-ink">Total payroll cost</span>
        </div>

        <div className="relative max-w-[320px]">
          <HeroFigure label="Employee net pay" value={formatCurrency(current.total_netSalary)} />
        </div>

        <div className="relative flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button
            onClick={() => download("bank")}
            disabled={downloading}
            className={cn("bg-cream text-panel shadow-none hover:bg-white", focusRingOnPanel)}
          >
            <ArrowDownIcon />
            Download bank advice
          </Button>
          <button
            type="button"
            onClick={() => download("internal")}
            disabled={downloading}
            className={cn(PANEL_LINK_CLASS, "cursor-pointer")}
          >
            Open the detailed report
          </button>
        </div>
      </section>

      <DashboardCard
        title="Change from last payroll"
        className="xl:col-span-4"
      >
        <dl className="flex flex-col">
          <DetailRow label="Gross">{change(variance.gross_salary_variance)}</DetailRow>
          <DetailRow label="Net">{change(variance.netSalary_variance)}</DetailRow>
          <DetailRow label="Deductions">{change(variance.deductions_variance)}</DetailRow>
          <DetailRow label="Payroll cost">{change(variance.payroll_cost_variance)}</DetailRow>
          <DetailRow label="Employees">{change(variance.employee_count_variance, true)}</DetailRow>
        </dl>
      </DashboardCard>
    </div>
  );
};

export default PaySummary;
