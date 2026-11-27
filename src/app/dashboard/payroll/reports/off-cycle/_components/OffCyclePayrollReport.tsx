"use client";

import { useRouter } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";

import { DetailRow, formatDay } from "@/app/dashboard/performance/_components/detail-row";
import {
  CATEGORY_COLORS,
  ChartKey,
  RankedBars,
  ReportBarChart,
} from "@/features/reports/ui/report-charts";
import { moneyColumn } from "@/features/reports/ui/report-columns";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatTile } from "@/shared/ui/stat-tile";
import { formatCurrency } from "@/shared/utils/formatCurrency";

type Payment = {
  employeeId: string;
  name: string;
  payrollDate: string;
  type: string;
  amount: string;
  taxable: boolean;
};

type Totals = { gross: number; tax: number; net: number };

type TaxImpactLine = {
  payrollDate: string;
  gross: string;
  pension: string;
  nhf: string;
  paye: string;
  net: string;
  type: string;
};

export type PayrollDashboardData = {
  summary: Payment[];
  vsRegular: { regular: Totals; offCycle: Totals; offPercent: number };
  typeBreakdown: { type: string; total: string }[];
  taxImpact: { lines: TaxImpactLine[]; totalRegularTax: string };
};

const SERIES = [
  { key: "net", label: "Net", color: CATEGORY_COLORS[0] },
  { key: "pension", label: "Pension", color: CATEGORY_COLORS[2] },
  { key: "paye", label: "PAYE", color: CATEGORY_COLORS[1] },
  { key: "nhf", label: "NHF", color: CATEGORY_COLORS[3] },
] as const;

function typeLabel(type: string) {
  const words = type.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const columns: ColumnDef<Payment>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    cell: ({ row }) => <span className="font-medium capitalize text-ink">{row.original.name}</span>,
  },
  { accessorKey: "type", header: "Type", cell: ({ row }) => typeLabel(row.original.type) },
  moneyColumn<Payment>("amount", "Amount"),
  { accessorKey: "taxable", header: "Taxable", cell: ({ row }) => (row.original.taxable ? "Yes" : "No") },
  {
    accessorKey: "payrollDate",
    header: ({ column }) => <SortHeader column={column} label="Date" />,
    cell: ({ row }) => formatDay(row.original.payrollDate),
  },
];

/** One bar per pay date, since a date can hold several off-cycle payments. */
function toDateRows(lines: TaxImpactLine[]) {
  const dates = new Map<string, { net: number; pension: number; paye: number; nhf: number; gross: number }>();
  for (const line of lines) {
    const total = dates.get(line.payrollDate) ?? { net: 0, pension: 0, paye: 0, nhf: 0, gross: 0 };
    total.net += Number(line.net);
    total.pension += Number(line.pension);
    total.paye += Number(line.paye);
    total.nhf += Number(line.nhf);
    total.gross += Number(line.gross);
    dates.set(line.payrollDate, total);
  }
  return Array.from(dates, ([date, total]) => ({
    date,
    label: format(new Date(date), "d MMM"),
    title: format(new Date(date), "d MMMM yyyy"),
    ...total,
  })).sort((a, b) => a.date.localeCompare(b.date));
}

function TotalsCard({ title, totals }: { title: string; totals: Totals }) {
  return (
    <DashboardCard title={title}>
      <dl>
        <DetailRow label="Gross">{formatCurrency(totals.gross)}</DetailRow>
        <DetailRow label="Tax">{formatCurrency(totals.tax)}</DetailRow>
        <DetailRow label="Net">{formatCurrency(totals.net)}</DetailRow>
      </dl>
    </DashboardCard>
  );
}

export default function OffCyclePayrollReport({ data }: { data: PayrollDashboardData }) {
  const router = useRouter();
  const { vsRegular, summary, typeBreakdown, taxImpact } = data;
  const rows = toDateRows(taxImpact.lines);

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3">
        <TotalsCard title="Regular payroll" totals={vsRegular.regular} />
        <TotalsCard title="Off-cycle payroll" totals={vsRegular.offCycle} />
        <StatTile
          label="Off-cycle share"
          value={`${vsRegular.offPercent.toFixed(1)}%`}
          footer="Of gross pay across both"
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12">
        <DashboardCard title="By type" description="Total paid" className="xl:col-span-4">
          {typeBreakdown.length ? (
            <RankedBars
              rows={typeBreakdown.map((item) => ({ label: typeLabel(item.type), value: Number(item.total) }))}
            />
          ) : (
            <EmptyNote>No off-cycle payments yet.</EmptyNote>
          )}
        </DashboardCard>

        <DashboardCard
          title="Tax impact"
          description="Where each pay date’s gross went"
          className="xl:col-span-8"
          action={<ChartKey series={SERIES} />}
        >
          {rows.length ? (
            <ReportBarChart
              name="Off-cycle pay by date"
              rows={rows}
              series={SERIES}
              stacked
              extraTooltipRows={(row) => [{ label: "Gross", value: formatCurrency(row.gross) }]}
            />
          ) : (
            <EmptyNote>No off-cycle payments yet.</EmptyNote>
          )}
        </DashboardCard>
      </div>

      <section>
        <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">Payments</h2>
        <DataTable
          columns={columns}
          data={summary}
          filterKey="name"
          filterPlaceholder="Search employees"
          onRowClick={(row) => router.push(`/dashboard/employees/${row.employeeId}?tab=payroll`)}
        />
      </section>
    </>
  );
}
