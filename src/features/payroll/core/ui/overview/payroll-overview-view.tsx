"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { addDays, format, isValid, parse, parseISO, subMonths } from "date-fns";
import { useSession } from "next-auth/react";

import { DetailRow } from "@/app/dashboard/performance/_components/detail-row";
import { PaydayCard } from "@/features/home/dashboard/ui/payday-card";
import { ClientGuard } from "@/lib/guard/ClientGuard";
import { useNextPayDate } from "@/shared/hooks/use-next-pay-date";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Figure, Skeleton } from "@/shared/ui/dashboard-card";
import {
  CheckCircleIcon,
  FolderIcon,
  GiftIcon,
  PlusIcon,
  ReceiptIcon,
  WalletIcon,
} from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { StatTile } from "@/shared/ui/stat-tile";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import type { PayrollDashboard, RunSummary } from "@/types/payroll.type";

import { PayrollCostChart } from "./payroll-cost-chart";

const COLUMNS = "grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12";

const monthLabel = (month: string) => format(parse(month, "yyyy-MM", new Date()), "MMMM yyyy");

function totalsFor(runs: RunSummary[]) {
  const sum = (pick: (run: RunSummary) => string) =>
    runs.reduce((total, run) => total + Number(pick(run)), 0);
  return {
    gross: sum((r) => r.totalGross),
    deductions: sum((r) => r.totalDeductions),
    bonuses: sum((r) => r.totalBonuses),
    net: sum((r) => r.totalNet),
    cost: sum((r) => r.costPerRun),
  };
}

function OverviewSkeleton() {
  return (
    <>
      <div className={COLUMNS}>
        <Skeleton className="h-[240px] rounded-[20px] xl:col-span-5" />
        <Skeleton className="h-[240px] rounded-[20px] xl:col-span-7" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:gap-5 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[112px] rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-[340px] rounded-[20px]" />
    </>
  );
}

function MonthCard({
  runs,
  months,
  selected,
  onSelect,
}: {
  runs: RunSummary[];
  months: string[];
  selected: string;
  onSelect: (month: string) => void;
}) {
  const inMonth = runs.filter((run) => run.payrollMonth === selected);
  const previousMonth = months.find((month) => month < selected && runs.some((r) => r.payrollMonth === month));
  const totals = totalsFor(inMonth);
  const previous = previousMonth
    ? totalsFor(runs.filter((run) => run.payrollMonth === previousMonth))
    : null;
  const change =
    previous && previous.cost ? Math.round(((totals.cost - previous.cost) / previous.cost) * 100) : null;
  const latestRun = inMonth[0];

  return (
    <DashboardCard
      title="This pay period"
      className="xl:col-span-7"
      action={
        <Select value={selected} onValueChange={onSelect}>
          <SelectTrigger aria-label="Pay period" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {months.map((month) => (
              <SelectItem key={month} value={month}>
                {monthLabel(month)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      {inMonth.length === 0 ? (
        <EmptyNote>No payroll has been run for {monthLabel(selected)}.</EmptyNote>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <Figure
              value={formatCurrency(totals.cost)}
              label={
                change === null
                  ? "Total payroll cost"
                  : `Total payroll cost, ${change === 0 ? "same as" : `${Math.abs(change)}% ${change > 0 ? "more than" : "less than"}`} ${monthLabel(previousMonth as string)}`
              }
            />
            <StatusBadge status={latestRun.paymentStatus as StatusBadgeProps["status"]} />
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line-faint pt-5 md:grid-cols-4">
            <Figure value={formatCurrency(totals.gross)} label="Gross pay" size="sm" />
            <Figure value={formatCurrency(totals.net)} label="Net pay" size="sm" />
            <Figure value={formatCurrency(totals.deductions)} label="Deductions" size="sm" />
            <Figure value={formatCurrency(totals.bonuses)} label="Bonuses" size="sm" />
          </div>
        </>
      )}
    </DashboardCard>
  );
}

export function PayrollOverviewView() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [selectedMonth, setSelectedMonth] = useState(() => format(new Date(), "yyyy-MM"));

  const {
    data: dashboard,
    isPending,
    refetch,
  } = useQuery<PayrollDashboard>({
    queryKey: ["payrollDashboard"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      // No month filter: the period picker and comparisons need every run.
      const res = await axios.get("/api/payroll-report/company-payroll");
      return res.data.data;
    },
  });

  const payDate = useNextPayDate();

  const months = useMemo(() => {
    const recent = Array.from({ length: 12 }, (_, i) => format(subMonths(new Date(), i), "yyyy-MM"));
    const fromRuns = dashboard?.runSummaries?.map((run) => run.payrollMonth) ?? [];
    return Array.from(new Set([...recent, ...fromRuns])).sort((a, b) => b.localeCompare(a));
  }, [dashboard]);

  const parsedPayDate = payDate.data ? parseISO(payDate.data) : null;
  const taxFilingDate =
    parsedPayDate && isValid(parsedPayDate) ? format(addDays(parsedPayDate, 10), "d MMM yyyy") : "–";
  const ytd = dashboard?.yearToDate;

  return (
    <ClientGuard need={["dashboard.login", "payroll.run.calculate"]} onMissing="/dashboard">
      <PageHeader
        title="Payroll overview"
        description="Your payroll costs, pay dates and year-to-date totals."
      >
        <Button variant="outline" asChild>
          <Link href="/dashboard/employees/invite">
            <PlusIcon />
            Add employee
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard/payroll/taxes">
            <FolderIcon />
            Remittances
          </Link>
        </Button>
        <Button asChild>
          <Link href="/dashboard/payroll">
            <WalletIcon />
            Run payroll
          </Link>
        </Button>
      </PageHeader>

      {isPending ? (
        <OverviewSkeleton />
      ) : !dashboard ? (
        <LoadError message="The payroll overview didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          <div className={COLUMNS}>
            <div className="flex min-w-0 xl:col-span-5">
              <PaydayCard
                nextPayDate={payDate.data}
                loading={payDate.isPending}
                canManagePayroll
              />
            </div>
            <MonthCard
              runs={dashboard.runSummaries ?? []}
              months={months}
              selected={selectedMonth}
              onSelect={setSelectedMonth}
            />
          </div>

          <section aria-label="Year to date" className="grid grid-cols-2 gap-4 sm:gap-5 xl:grid-cols-4">
            <StatTile icon={<WalletIcon />} label="Gross this year" value={formatCurrency(Number(ytd?.totalGrossYTD ?? 0))} />
            <StatTile icon={<ReceiptIcon />} label="Deductions this year" value={formatCurrency(Number(ytd?.totalDeductionsYTD ?? 0))} />
            <StatTile icon={<GiftIcon />} label="Bonuses this year" value={formatCurrency(Number(ytd?.totalBonusesYTD ?? 0))} />
            <StatTile icon={<CheckCircleIcon />} label="Net pay this year" value={formatCurrency(Number(ytd?.totalNetYTD ?? 0))} />
          </section>

          <div className={COLUMNS}>
            <PayrollCostChart trend={dashboard.costTrend ?? []} className="xl:col-span-8" />
            <DashboardCard title="At a glance" className="xl:col-span-4">
              <dl className="flex flex-col">
                <DetailRow label="Employees">{Number(dashboard.headcount).toLocaleString()}</DetailRow>
                <DetailRow label="Monthly salaries">
                  {formatCurrency(Number(dashboard.totalCurrentSalary ?? 0))}
                </DetailRow>
                <DetailRow label="Tax filing date">{taxFilingDate}</DetailRow>
              </dl>
            </DashboardCard>
          </div>
        </>
      )}
    </ClientGuard>
  );
}
